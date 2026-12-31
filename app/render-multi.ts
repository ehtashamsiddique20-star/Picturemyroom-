// Multi reference rendering for product relevancy.
//
// Tash live test, 2026-12-27: dots and room preservation were fine, but
// the pictured furniture was far from the product the link opens. Text
// traits alone cannot carry a product's exact shape, so the planned
// products' own photos are now sent as reference images.
//
// Tash live test, 2026-12-29: Flux multi pictured items were not exact,
// not even close. Primary is now Seedream 4.5 Edit, built for product
// composites from multiple sources with identity preservation.
// Schema verified on fal docs 2026-12-29
// (fal.ai/docs/model-api-reference/image-generation-api/bytedance-seedream-v4.5):
// endpoint fal-ai/bytedance/seedream/v4.5/edit, required prompt and
// image_urls, up to 10 image inputs (only last 10 used if more),
// image_size enum square_hd, square, portrait_4_3, portrait_16_9,
// landscape_4_3, landscape_16_9, auto_2K, auto_4K, num_images and
// max_images 1 to 6 with inputs plus outputs at most 15, seed,
// sync_mode, enable_safety_checker. Output images list of Image.
// Price $0.04 per edit, same order as Flux. Room plus all eight
// planned pieces is nine inputs, inside the ten input cap, so every
// planned piece now gets its exact product photo as a reference.
// Fallback chain on any failure before an image: Seedream, then Flux
// multi with five hero references, then Flux single.
//
// Separate reference images were chosen over one labelled contact sheet.
// The project has no image compositing dependency, and a sheet risks the
// model copying grid lines or number labels into the room. Separate
// images map cleanly to "Image 2", "Image 3" and so on in the prompt.
//
// Product photos are served from picturemyroom.com itself, so reference
// URLs are stable and never expire like the old signed catalogue links.
//
// Cost: multi is billed per generated image, about $0.04 to $0.048 for
// one image, the same order as the single image endpoint at $0.04.
// Tash live test, 2026-12-27: a multi request was accepted and then
// failed with no image, and the visitor only saw an error. Now any
// multi failure before a successful image falls back to single once.
// A failed generation should not charge. The one risk left is a multi
// timeout where generation later completes unseen, which could mean
// paying for both. That is accepted over showing a dead end, and the
// fallback only runs when no image was returned, so the visitor never
// receives or is counted for two designs.

export type ReferencePick = {
  piece: string;
  productId?: string;
  name?: string;
  look?: string;
  colour?: string;
  claim?: "exact" | "closest";
  imageUrl?: string;
  imageKind?: "isolated" | "scene" | "unknown";
};

// Hero pieces first. The bed has no catalogue piece yet, so the sofa is
// the main seat reference where planned, and the armchair leads in a
// bedroom. Curtains and wall art are flat and carry well in text, so
// they are last in line for a reference slot.
export const REFERENCE_PRIORITY = [
  "Sofa",
  "Armchair",
  "Rug",
  "Coffee table",
  "Side table",
  "Floor lamp",
  "Curtains",
  "Wall art",
];

export const MAX_SEEDREAM_INPUTS = 10;
export const MAX_PRODUCT_REFERENCES = MAX_SEEDREAM_INPUTS - 1;
export const MAX_NANO_BANANA_INPUTS = 14;
export const MAX_NANO_BANANA_REFERENCES = MAX_NANO_BANANA_INPUTS - 1;
export const MAX_FLUX_MULTI_REFERENCES = 5;

export const NANO_BANANA_PRO_ENDPOINT =
  "https://queue.fal.run/fal-ai/nano-banana-pro/edit";
export const SEEDREAM_ENDPOINT =
  "https://queue.fal.run/fal-ai/bytedance/seedream/v4.5/edit";
export const MULTI_ENDPOINT = "https://queue.fal.run/fal-ai/flux-pro/kontext/multi";
export const SINGLE_ENDPOINT = "https://queue.fal.run/fal-ai/flux-pro/kontext";
export const BRIA_EMBED_ENDPOINT = "https://queue.fal.run/bria/embed-product";

// Stable product photo on our own domain. Only plain numeric catalogue
// ids are accepted, so a forged pick can never point the model at an
// arbitrary image. Availability is checked by the caller against the
// catalogue before a pick reaches this module.
export function productImageUrl(productId: string | undefined): string | null {
  if (!productId || !/^\d+$/.test(productId)) return null;
  return `https://picturemyroom.com/products/${productId}.jpg`;
}

export type ProductReference = {
  pick: ReferencePick;
  imageUrl: string;
};

// Choose which planned pieces get a reference photo, hero pieces first,
// one reference per piece, capped. Picks without a usable product photo
// are skipped and keep their exact text traits in the prompt.
export function selectProductReferences(
  picks: ReferencePick[],
  opts?: { includeClosest?: boolean; maxReferences?: number }
): ProductReference[] {
  const byPiece = new Map<string, ReferencePick>();
  for (const pick of picks) {
    // Closest matches are not pictured exact products in the normal
    // visitor path, so their photo is not sent as an exact identity
    // reference there. The owner Nano test explicitly includes every
    // valid planned product so the same picks can be compared.
    if (pick.claim === "closest" && !opts?.includeClosest) continue;
    if (!byPiece.has(pick.piece)) byPiece.set(pick.piece, pick);
  }
  const refs: ProductReference[] = [];
  const maxReferences = opts?.maxReferences ?? MAX_PRODUCT_REFERENCES;
  for (const piece of REFERENCE_PRIORITY) {
    if (refs.length >= maxReferences) break;
    const pick = byPiece.get(piece);
    if (!pick) continue;
    // Prefer a clean isolated catalogue cutout when one is recorded.
    // Many current catalogue photos are room scenes. Bria can often
    // isolate the named product, but scene photos remain a real risk
    // for edge bleed and wrong object selection, so they are not
    // treated as equal to a cutout in the data model.
    const imageUrl =
      pick.imageKind === "isolated" && pick.imageUrl && /^https:\/\//i.test(pick.imageUrl)
        ? pick.imageUrl
        : productImageUrl(pick.productId);
    if (!imageUrl) continue;
    refs.push({ pick, imageUrl });
  }
  return refs;
}

// Prompt block that maps each reference image to its piece. Image 1 is
// always the room photo. Product images follow in reference order, so
// the first product reference is Image 2.
export function referencePrompt(refs: ProductReference[]): string {
  if (!refs.length) return "";
  const lines = refs.map((ref, i) => {
    const look = (ref.pick.look || ref.pick.name || ref.pick.piece).trim();
    return (
      `Image ${i + 2} is the exact ${ref.pick.piece.toLowerCase()} to place in the room: ${look}. ` +
      `Copy it exactly as photographed: same shape, colour, material, proportions, legs or base, arms or edges, pattern and details. ` +
      `No similar substitute. Do not copy the background of Image ${i + 2}.`
    );
  });
  const lock =
    `Exact product lock first: identity matters more than style. ` +
    `Copy every referenced product exactly as photographed. Never change its shape, colour, material, pattern, proportions, legs, arms, edges or details to fit a style. ` +
    `Place exactly one of each referenced piece. No duplicate seating, no matching extra armchairs, no second sofa, and no extra copy of any referenced piece. `;
  return (
    lock +
    `Reference images guide this edit. Image 1 is the room photo. ` +
    `Keep the room in Image 1 exactly as it is, with the same walls, windows, doors, ceiling, camera angle and layout, and furnish that room. ` +
    lines.join(" ") +
    ` These are the exact products that will be sold from this picture, so identity matters more than styling. ` +
    `Place exactly one of each referenced piece, fully visible, at a realistic size for the room, with natural shadows and light matching Image 1. ` +
    `Photorealistic result, like a real photograph of the finished room. No text, no labels, no numbers on the picture. ` +
    `Exact product lock last: check every referenced piece once more. It must be the same product as its reference image, not a style inspired substitute, and it must appear exactly once.`
  );
}

export type RenderRequest = {
  prompt: string;
  imageUrl: string;
  aspectRatio?: string;
};

export function buildMultiPayload(req: RenderRequest, refs: ProductReference[]) {
  return {
    prompt: req.prompt,
    image_urls: [req.imageUrl, ...refs.map((r) => r.imageUrl)],
    output_format: "jpeg",
    guidance_scale: 3.5,
    enhance_prompt: false,
    aspect_ratio: req.aspectRatio,
    num_images: 1,
  };
}

// Seedream image_size is an enum, not an aspect_ratio string. Map the
// photo ratio to the nearest named size. Ratios with no named size use
// auto_2K so the model follows the room photo instead of forcing a crop.
export function seedreamImageSize(aspectRatio?: string): string {
  switch (aspectRatio) {
    case "16:9":
    case "21:9":
      return "landscape_16_9";
    case "4:3":
      return "landscape_4_3";
    case "1:1":
      return "square_hd";
    case "3:4":
      return "portrait_4_3";
    case "9:16":
    case "9:21":
      return "portrait_16_9";
    default:
      return "auto_2K";
  }
}

// Exact Seedream 4.5 edit schema fields only. No guidance_scale,
// aspect_ratio or output_format, those belong to Flux and are not in
// the Seedream schema. One generation, one output image.
export function buildSeedreamPayload(req: RenderRequest, refs: ProductReference[]) {
  return {
    prompt: req.prompt,
    image_urls: [req.imageUrl, ...refs.map((r) => r.imageUrl)].slice(0, MAX_SEEDREAM_INPUTS),
    image_size: seedreamImageSize(req.aspectRatio),
    num_images: 1,
    max_images: 1,
    sync_mode: false,
    enable_safety_checker: true,
  };
}

const NANO_ASPECT_RATIOS = new Set([
  "auto", "21:9", "16:9", "3:2", "4:3", "5:4", "1:1", "4:5", "3:4", "2:3", "9:16",
]);

// Nano Banana Pro edit schema on fal: prompt, image_urls up to 14
// inputs, num_images, aspect_ratio, output_format, resolution and
// limit_generations. 2K is the same US$0.15 test price as 1K. One
// output only, so one owner tap cannot spend on variations.
export function buildNanoBananaProPayload(req: RenderRequest, refs: ProductReference[]) {
  return {
    prompt: req.prompt,
    image_urls: [req.imageUrl, ...refs.map((r) => r.imageUrl)].slice(
      0,
      MAX_NANO_BANANA_INPUTS
    ),
    num_images: 1,
    aspect_ratio:
      req.aspectRatio && NANO_ASPECT_RATIOS.has(req.aspectRatio)
        ? req.aspectRatio
        : "auto",
    output_format: "jpeg",
    resolution: "2K",
    limit_generations: true,
  };
}

// The expensive exact test is owner only. The route passes the owner
// flag from the server reservation, never a client claim. Every other
// request stays on the normal Seedream path and guardrails.
export type RenderEngine = "bria-exact" | "nano-banana-pro" | "seedream";

export function resolveRenderEngine(
  requested: unknown,
  owner: boolean
): RenderEngine {
  if (!owner) return "seedream";
  if (requested === "bria-exact") return "bria-exact";
  if (requested === "nano-banana-pro") return "nano-banana-pro";
  return "seedream";
}

export function buildSinglePayload(req: RenderRequest) {
  return {
    prompt: req.prompt,
    image_url: req.imageUrl,
    output_format: "jpeg",
    guidance_scale: 3.5,
    enhance_prompt: false,
    aspect_ratio: req.aspectRatio,
  };
}

export type RenderOutcome = {
  imageUrl: string;
  width: number;
  height: number;
  mode: "bria-exact" | "nano-banana-pro" | "seedream" | "multi" | "single";
  fallback: boolean;
  referenceCount: number;
  placements?: BriaPlacement[];
  hotspots?: BriaHotspot[];
  emptyRoomUrl?: string;
};


export type BriaPlacement = {
  piece: string;
  productId?: string;
  imageUrl: string;
  coordinates: { x: number; y: number; width: number; height: number };
};

export type BriaHotspot = {
  n: number;
  piece: string;
  productId?: string;
  x: number;
  y: number;
  bx: number;
  by: number;
  bw: number;
  bh: number;
};

// Normalised living room layout. Coordinates are top left plus size as
// fractions of the empty room image. The order returned for Bria is
// occlusion order, back to front: curtains and art on the wall, rug on
// the floor, sofa and lamp behind, side table and armchair mid ground,
// coffee table in front. Portrait rooms get a narrower, taller stack.
const BRIA_LAYOUT_LANDSCAPE: Record<string, [number, number, number, number]> = {
  Curtains: [0.02, 0.06, 0.15, 0.56],
  "Wall art": [0.39, 0.08, 0.22, 0.2],
  Rug: [0.17, 0.66, 0.66, 0.27],
  Sofa: [0.23, 0.36, 0.54, 0.34],
  "Floor lamp": [0.05, 0.32, 0.11, 0.45],
  "Side table": [0.79, 0.52, 0.13, 0.23],
  Armchair: [0.74, 0.46, 0.23, 0.36],
  "Coffee table": [0.38, 0.61, 0.26, 0.2],
};
const BRIA_LAYOUT_PORTRAIT: Record<string, [number, number, number, number]> = {
  Curtains: [0.01, 0.05, 0.18, 0.48],
  "Wall art": [0.34, 0.1, 0.32, 0.16],
  Rug: [0.1, 0.7, 0.8, 0.24],
  Sofa: [0.16, 0.4, 0.68, 0.27],
  "Floor lamp": [0.03, 0.34, 0.13, 0.4],
  "Side table": [0.8, 0.52, 0.16, 0.19],
  Armchair: [0.67, 0.54, 0.3, 0.3],
  "Coffee table": [0.33, 0.65, 0.36, 0.17],
};
export const BRIA_OCCLUSION_ORDER = [
  "Curtains",
  "Wall art",
  "Rug",
  "Sofa",
  "Floor lamp",
  "Side table",
  "Armchair",
  "Coffee table",
];

export function briaPlacements(
  refs: ProductReference[],
  width: number,
  height: number
): BriaPlacement[] {
  const safeWidth = Math.max(1, Math.round(width) || 1600);
  const safeHeight = Math.max(1, Math.round(height) || 1200);
  const layout = safeHeight > safeWidth ? BRIA_LAYOUT_PORTRAIT : BRIA_LAYOUT_LANDSCAPE;
  const byPiece = new Map(refs.map((ref) => [ref.pick.piece, ref]));
  const placements: BriaPlacement[] = [];
  for (const piece of BRIA_OCCLUSION_ORDER) {
    const ref = byPiece.get(piece);
    const box = layout[piece];
    if (!ref || !box) continue;
    const [fx, fy, fw, fh] = box;
    placements.push({
      piece,
      productId: ref.pick.productId,
      imageUrl: ref.imageUrl,
      coordinates: {
        x: Math.round(fx * safeWidth),
        y: Math.round(fy * safeHeight),
        width: Math.max(1, Math.round(fw * safeWidth)),
        height: Math.max(1, Math.round(fh * safeHeight)),
      },
    });
  }
  return placements;
}

export function buildBriaEmbedPayload(
  emptyRoomUrl: string,
  placements: BriaPlacement[],
  seed = 5555
) {
  return {
    image_source: emptyRoomUrl,
    products: placements.map((placement) => ({
      image_source: placement.imageUrl,
      coordinates: placement.coordinates,
    })),
    seed,
    sync_mode: false,
  };
}

// Numbers come from the placement boxes themselves. No Florence
// guessing, so a dot cannot drift onto a different object. The dot is
// centred in the box, with rug and curtains nudged toward the visible
// interior of the piece. Canonical numbering is applied by the route
// and client through design-state reconciliation.
export function briaHotspots(
  placements: BriaPlacement[],
  width: number,
  height: number,
  orderedPieces: string[]
): BriaHotspot[] {
  const safeWidth = Math.max(1, width || 1600);
  const safeHeight = Math.max(1, height || 1200);
  return placements
    .map((placement) => {
      const { x, y, width: w, height: h } = placement.coordinates;
      const centreY =
        placement.piece === "Rug"
          ? y + h * 0.42
          : placement.piece === "Curtains"
            ? y + h * 0.42
            : y + h / 2;
      return {
        n: orderedPieces.indexOf(placement.piece) + 1,
        piece: placement.piece,
        productId: placement.productId,
        x: Math.min(92, Math.max(8, ((x + w / 2) / safeWidth) * 100)),
        y: Math.min(92, Math.max(8, (centreY / safeHeight) * 100)),
        bx: (x / safeWidth) * 100,
        by: (y / safeHeight) * 100,
        bw: (w / safeWidth) * 100,
        bh: (h / safeHeight) * 100,
      };
    })
    .filter((spot) => spot.n > 0)
    .sort((a, b) => a.n - b.n);
}

export class RenderServiceError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

type FetchFn = (url: string, init?: any) => Promise<any>;

type SubmitOptions = {
  fetchFn: FetchFn;
  headers: Record<string, string>;
  engine?: RenderEngine;
  nanoBananaPrompt?: string;
  seedreamPrompt?: string;
  multiPrompt: string;
  singlePrompt: string;
  imageUrl: string;
  aspectRatio?: string;
  refs: ProductReference[];
  deadlineMs: number;
  sleep?: (ms: number) => Promise<void>;
  now?: () => number;
  log?: (message: string) => void;
};

const defaultSleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

// Fal queue status is cheap and completion is the long pole. Poll
// quickly at first, then back off, instead of sleeping a fixed 2.5s
// before even the first check. This removes up to about 2.5s of pure
// waiting after the model has already finished, with no quality change.
export function renderPollDelayMs(elapsedMs: number): number {
  if (elapsedMs < 10000) return 700;
  if (elapsedMs < 30000) return 1200;
  return 2000;
}

// One attempt's failure, with the stage it died at. Stage and status go
// to the server log so the next failure is diagnosable. Detail is a
// short sanitised provider message, never the photo, prompt or key.
class RenderAttemptError extends Error {
  stage: "validate" | "submit" | "poll" | "result" | "timeout";
  status: number | string;
  detail: string;
  constructor(stage: RenderAttemptError["stage"], status: number | string, detail = "") {
    super(`render ${stage} failed (${status})`);
    this.stage = stage;
    this.status = status;
    this.detail = detail;
  }
}

function sanitiseDetail(value: unknown): string {
  let text = "";
  if (typeof value === "string") text = value;
  else if (value && typeof value === "object") {
    const v: any = value;
    text = String(v.detail?.[0]?.msg || v.detail || v.error || v.message || "");
    if (text === "[object Object]") text = "";
  }
  return text
    .replace(/data:image\/[a-z+]+;base64,[A-Za-z0-9+/=]+/gi, "[photo]")
    .replace(/[A-Za-z0-9+/]{80,}={0,2}/g, "[data]")
    .replace(/Key\s+\S+/gi, "Key [hidden]")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 160);
}

// Inputs are normalised before any paid call. The room photo arrives
// from the Studio as a base64 data URI, which fal file inputs accept,
// and product references are stable https URLs on our own domain. A
// very large data URI makes the multi payload heavy and fragile, so
// past the limit the proven single endpoint runs directly instead.
export const MAX_MULTI_ROOM_DATA_URI = 2500000;

export function multiInputsUsable(imageUrl: string, refs: ProductReference[]): boolean {
  if (!refs.length) return false;
  if (!refs.every((r) => /^https:\/\//i.test(r.imageUrl))) return false;
  if (/^https:\/\//i.test(imageUrl)) return true;
  if (!/^data:image\/(jpeg|jpg|png|webp);base64,/i.test(imageUrl)) return false;
  return imageUrl.length <= MAX_MULTI_ROOM_DATA_URI;
}

// Submit one render and poll it to completion. When product references
// exist the multi endpoint goes first. Any multi failure before a
// successful image, submit rejection, poll failure, completed with no
// image, network error or timeout, falls back to the single image
// endpoint once. The caller reserves the design once before calling
// this, so fallback never double counts the allowance, and success is
// counted once by the caller. The multi attempt gets at most about
// half the overall budget so the fallback keeps time to finish.
export async function submitRender(opts: SubmitOptions): Promise<RenderOutcome> {
  const sleep = opts.sleep || defaultSleep;
  const now = opts.now || Date.now;
  const log = opts.log || (() => {});
  const startedAt = now();
  const useMulti = multiInputsUsable(opts.imageUrl, opts.refs);
  if (opts.refs.length && !useMulti) {
    log(
      `[render] mode=multi stage=validate status=skipped refs=${opts.refs.length} ` +
        `room=${opts.imageUrl.startsWith("data:") ? `data-uri-${opts.imageUrl.length}` : "url"}, using single`
    );
  }

  const refsFor = (mode: RenderOutcome["mode"]) =>
    mode === "nano-banana-pro"
      ? opts.refs.slice(0, MAX_NANO_BANANA_REFERENCES)
      : mode === "seedream"
        ? opts.refs
            .filter((ref) => ref.pick.claim !== "closest")
            .slice(0, MAX_PRODUCT_REFERENCES)
        : mode === "multi"
          ? opts.refs
              .filter((ref) => ref.pick.claim !== "closest")
              .slice(0, MAX_FLUX_MULTI_REFERENCES)
          : [];
  const attempt = async (
    mode: RenderOutcome["mode"],
    attemptDeadlineMs: number
  ): Promise<RenderOutcome> => {
    const endpoint =
      mode === "nano-banana-pro"
        ? NANO_BANANA_PRO_ENDPOINT
        : mode === "seedream"
          ? SEEDREAM_ENDPOINT
          : mode === "multi"
            ? MULTI_ENDPOINT
            : SINGLE_ENDPOINT;
    const payload =
      mode === "nano-banana-pro"
        ? buildNanoBananaProPayload(
            {
              prompt: opts.nanoBananaPrompt || opts.seedreamPrompt || opts.multiPrompt,
              imageUrl: opts.imageUrl,
              aspectRatio: opts.aspectRatio,
            },
            refsFor(mode)
          )
        : mode === "seedream"
          ? buildSeedreamPayload(
              {
                prompt: opts.seedreamPrompt || opts.multiPrompt,
                imageUrl: opts.imageUrl,
                aspectRatio: opts.aspectRatio,
              },
              refsFor(mode)
            )
          : mode === "multi"
          ? buildMultiPayload(
              { prompt: opts.multiPrompt, imageUrl: opts.imageUrl, aspectRatio: opts.aspectRatio },
              refsFor(mode)
            )
          : buildSinglePayload({
              prompt: opts.singlePrompt,
              imageUrl: opts.imageUrl,
              aspectRatio: opts.aspectRatio,
            });

    const attemptStartedAt = now();
    let queue: { statusUrl: string; responseUrl: string };
    try {
      const res = await opts.fetchFn(endpoint, {
        method: "POST",
        headers: opts.headers,
        body: JSON.stringify(payload),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        throw new RenderAttemptError("submit", res.status || "error", sanitiseDetail(json));
      }
      if (!json?.status_url || !json?.response_url) {
        throw new RenderAttemptError("submit", res.status || "no-queue-urls", sanitiseDetail(json));
      }
      queue = { statusUrl: json.status_url, responseUrl: json.response_url };
    } catch (err) {
      if (err instanceof RenderAttemptError) throw err;
      throw new RenderAttemptError("submit", "network", sanitiseDetail((err as Error)?.message));
    }
    const submittedAt = now();
    log(
      `[render] mode=${mode} stage=submit status=accepted refs=${refsFor(mode).length} ` +
        `submitMs=${submittedAt - attemptStartedAt}`
    );

    while (now() < attemptDeadlineMs) {
      await sleep(
        Math.min(
          renderPollDelayMs(now() - submittedAt),
          Math.max(0, attemptDeadlineMs - now())
        )
      );
      let sj: any;
      try {
        const st = await opts.fetchFn(queue.statusUrl, { headers: opts.headers });
        sj = await st.json().catch(() => null);
        if (!st.ok) {
          throw new RenderAttemptError("poll", st.status || "error", sanitiseDetail(sj));
        }
      } catch (err) {
        if (err instanceof RenderAttemptError) throw err;
        throw new RenderAttemptError("poll", "network", sanitiseDetail((err as Error)?.message));
      }
      if (sj?.status === "COMPLETED") {
        let oj: any;
        try {
          const out = await opts.fetchFn(queue.responseUrl, { headers: opts.headers });
          oj = await out.json().catch(() => null);
          if (!out.ok) {
            throw new RenderAttemptError("result", out.status || "error", sanitiseDetail(oj));
          }
        } catch (err) {
          if (err instanceof RenderAttemptError) throw err;
          throw new RenderAttemptError("result", "network", sanitiseDetail((err as Error)?.message));
        }
        const url = oj?.images?.[0]?.url || oj?.image?.url || oj?.url;
        if (!url || typeof url !== "string") {
          throw new RenderAttemptError("result", "no-image", sanitiseDetail(oj));
        }
        log(
          `[render] mode=${mode} stage=complete refs=${refsFor(mode).length} ` +
            `queueAndModelMs=${now() - submittedAt} attemptMs=${now() - attemptStartedAt}`
        );
        return {
          imageUrl: url,
          width: Number(oj?.images?.[0]?.width) || 0,
          height: Number(oj?.images?.[0]?.height) || 0,
          mode,
          fallback: false,
          referenceCount: refsFor(mode).length,
        };
      }
      if (sj?.status === "FAILED" || sj?.status === "ERROR") {
        throw new RenderAttemptError("poll", sj.status, sanitiseDetail(sj));
      }
    }
    throw new RenderAttemptError("timeout", "deadline");
  };

  // Normal chain: Seedream with every reference, then Flux multi with
  // hero references, then Flux single. Owner exact test chain: Nano
  // Banana Pro first, then the same Seedream chain. Each step only
  // runs when the step before it returned no image, so one success
  // ends the chain and the caller reservation is counted once.
  const useNano = opts.engine === "nano-banana-pro" && useMulti;
  const chain: RenderOutcome["mode"][] = useMulti
    ? useNano
      ? ["nano-banana-pro", "seedream", "multi", "single"]
      : ["seedream", "multi", "single"]
    : ["single"];
  const totalMs = Math.max(0, opts.deadlineMs - startedAt);
  const deadlines: Record<string, number> = useNano
    ? {
        "nano-banana-pro": startedAt + Math.floor(totalMs * 0.45),
        seedream: startedAt + Math.floor(totalMs * 0.75),
        multi: startedAt + Math.floor(totalMs * 0.92),
        single: opts.deadlineMs,
      }
    : {
        seedream: startedAt + Math.floor(totalMs * 0.55),
        multi: startedAt + Math.floor(totalMs * 0.85),
        single: opts.deadlineMs,
      };
  let lastError: RenderAttemptError | null = null;
  for (let i = 0; i < chain.length; i++) {
    const mode = chain[i];
    try {
      const outcome = await attempt(mode, deadlines[mode]);
      log(
        `[render] mode=${mode} refs=${outcome.referenceCount} fallback=${i > 0}`
      );
      return { ...outcome, fallback: i > 0 };
    } catch (err) {
      const e = err as RenderAttemptError;
      lastError = e;
      log(
        `[render] mode=${mode} stage=${e.stage || "unknown"} status=${e.status || "error"} refs=${refsFor(mode).length}` +
          `${e.detail ? ` detail=${e.detail}` : ""}` +
          (i < chain.length - 1 ? `, falling back to ${chain[i + 1]}` : "")
      );
    }
  }
  throw finalError(lastError as RenderAttemptError);
}


type BriaExactOptions = {
  fetchFn: FetchFn;
  headers: Record<string, string>;
  emptyRoomPrompt: string;
  imageUrl: string;
  aspectRatio?: string;
  refs: ProductReference[];
  orderedPieces: string[];
  photoWidth?: number;
  photoHeight?: number;
  deadlineMs: number;
  seed?: number;
  sleep?: (ms: number) => Promise<void>;
  now?: () => number;
  log?: (message: string) => void;
};

async function runFalQueue(
  opts: { fetchFn: FetchFn; headers: Record<string, string>; sleep: (ms: number) => Promise<void>; now: () => number },
  endpoint: string,
  payload: unknown,
  deadlineMs: number,
  mode: string
): Promise<{ imageUrl: string; width: number; height: number; submitMs: number; queueAndModelMs: number }> {
  const attemptStartedAt = opts.now();
  let queue: { statusUrl: string; responseUrl: string };
  try {
    const res = await opts.fetchFn(endpoint, {
      method: "POST",
      headers: opts.headers,
      body: JSON.stringify(payload),
    });
    const json = await res.json().catch(() => null);
    if (!res.ok) throw new RenderAttemptError("submit", res.status || "error", sanitiseDetail(json));
    if (!json?.status_url || !json?.response_url) {
      throw new RenderAttemptError("submit", res.status || "no-queue-urls", sanitiseDetail(json));
    }
    queue = { statusUrl: json.status_url, responseUrl: json.response_url };
  } catch (err) {
    if (err instanceof RenderAttemptError) throw err;
    throw new RenderAttemptError("submit", "network", sanitiseDetail((err as Error)?.message));
  }
  const submittedAt = opts.now();
  while (opts.now() < deadlineMs) {
    await opts.sleep(
      Math.min(
        renderPollDelayMs(opts.now() - submittedAt),
        Math.max(0, deadlineMs - opts.now())
      )
    );
    let sj: any;
    try {
      const st = await opts.fetchFn(queue.statusUrl, { headers: opts.headers });
      sj = await st.json().catch(() => null);
      if (!st.ok) throw new RenderAttemptError("poll", st.status || "error", sanitiseDetail(sj));
    } catch (err) {
      if (err instanceof RenderAttemptError) throw err;
      throw new RenderAttemptError("poll", "network", sanitiseDetail((err as Error)?.message));
    }
    if (sj?.status === "COMPLETED") {
      let oj: any;
      try {
        const out = await opts.fetchFn(queue.responseUrl, { headers: opts.headers });
        oj = await out.json().catch(() => null);
        if (!out.ok) throw new RenderAttemptError("result", out.status || "error", sanitiseDetail(oj));
      } catch (err) {
        if (err instanceof RenderAttemptError) throw err;
        throw new RenderAttemptError("result", "network", sanitiseDetail((err as Error)?.message));
      }
      const image = oj?.images?.[0] || oj?.image || {};
      const url = image?.url || oj?.url;
      if (!url || typeof url !== "string") {
        throw new RenderAttemptError("result", "no-image", sanitiseDetail(oj));
      }
      return {
        imageUrl: url,
        width: Number(image?.width) || 0,
        height: Number(image?.height) || 0,
        submitMs: submittedAt - attemptStartedAt,
        queueAndModelMs: opts.now() - submittedAt,
      };
    }
    if (sj?.status === "FAILED" || sj?.status === "ERROR") {
      throw new RenderAttemptError("poll", sj.status, sanitiseDetail(sj));
    }
  }
  throw new RenderAttemptError("timeout", `${mode}-deadline`);
}

// Owner Bria Exact test. Step one empties and restyles the shell with
// Seedream and no product references, so style cannot invent a set.
// Step two embeds the real catalogue product images at explicit pixel
// coordinates with Bria. Any failure before a Bria image throws to the
// route, which falls back once to the normal generative chain and
// downgrades exact claims there.
export async function submitBriaExact(opts: BriaExactOptions): Promise<RenderOutcome> {
  const sleep = opts.sleep || defaultSleep;
  const now = opts.now || Date.now;
  const log = opts.log || (() => {});
  if (!opts.refs.length) throw new RenderAttemptError("validate", "no-refs");
  const startedAt = now();
  const totalMs = Math.max(0, opts.deadlineMs - startedAt);
  const emptyDeadline = startedAt + Math.floor(totalMs * 0.45);
  const empty = await runFalQueue(
    { fetchFn: opts.fetchFn, headers: opts.headers, sleep, now },
    SEEDREAM_ENDPOINT,
    buildSeedreamPayload(
      { prompt: opts.emptyRoomPrompt, imageUrl: opts.imageUrl, aspectRatio: opts.aspectRatio },
      []
    ),
    emptyDeadline,
    "bria-empty-room"
  );
  const width = empty.width || opts.photoWidth || 1600;
  const height = empty.height || opts.photoHeight || 1200;
  const placements = briaPlacements(opts.refs, width, height);
  if (!placements.length) throw new RenderAttemptError("validate", "no-placements");
  log(
    `[render] mode=bria-exact stage=empty-room refs=${placements.length} size=${width}x${height} ` +
      `submitMs=${empty.submitMs} queueAndModelMs=${empty.queueAndModelMs}`
  );
  const embedded = await runFalQueue(
    { fetchFn: opts.fetchFn, headers: opts.headers, sleep, now },
    BRIA_EMBED_ENDPOINT,
    buildBriaEmbedPayload(empty.imageUrl, placements, opts.seed),
    opts.deadlineMs,
    "bria-exact"
  );
  const outWidth = embedded.width || width;
  const outHeight = embedded.height || height;
  log(
    `[render] mode=bria-exact stage=complete refs=${placements.length} fallback=false ` +
      `submitMs=${embedded.submitMs} queueAndModelMs=${embedded.queueAndModelMs} totalMs=${now() - startedAt}`
  );
  return {
    imageUrl: embedded.imageUrl,
    width: outWidth,
    height: outHeight,
    mode: "bria-exact",
    fallback: false,
    referenceCount: placements.length,
    placements,
    hotspots: briaHotspots(placements, width, height, opts.orderedPieces),
    emptyRoomUrl: empty.imageUrl,
  };
}

// Honest final message. It does not claim the design count was given
// back. The route releases the reservation and adds that sentence only
// when the release is confirmed.
function finalError(e: RenderAttemptError): RenderServiceError {
  if (e?.stage === "timeout") {
    return new RenderServiceError(
      "The design took too long to finish. Please tap Create again.",
      504
    );
  }
  return new RenderServiceError(
    "The design service could not finish this design from your photo. Please tap Create again. A different photo angle can also help.",
    502
  );
}
