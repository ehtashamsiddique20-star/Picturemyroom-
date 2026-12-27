// Multi reference rendering for product relevancy.
//
// Tash live test, 2026-12-27: dots and room preservation were fine, but
// the pictured furniture was far from the product the link opens. Text
// traits alone cannot carry a product's exact shape, so the planned
// products' own photos are now sent as reference images.
//
// Endpoint: fal-ai/flux-pro/kontext/multi, image_urls list, experimental.
// The published schema (fal docs, checked 2026-12-27) requires image_urls
// and states no maximum item count. We still cap references at the room
// plus five hero products. More references than that makes the prompt
// mapping harder for an experimental model to follow, and the remaining
// pieces keep their exact text traits. Five covers the pieces a buyer
// judges first: main seat, armchair, rug and tables in a living room,
// armchair, rug, side table, lamp and curtains in a bedroom.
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
// Fallback to single happens only when the multi submit is rejected
// immediately, before generation starts, so a design is never paid for
// twice. A multi request that was accepted and then fails does not fall
// back, because its generation may already have been charged.

export type ReferencePick = {
  piece: string;
  productId?: string;
  name?: string;
  look?: string;
  colour?: string;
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

export const MAX_PRODUCT_REFERENCES = 5;

export const MULTI_ENDPOINT = "https://queue.fal.run/fal-ai/flux-pro/kontext/multi";
export const SINGLE_ENDPOINT = "https://queue.fal.run/fal-ai/flux-pro/kontext";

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
export function selectProductReferences(picks: ReferencePick[]): ProductReference[] {
  const byPiece = new Map<string, ReferencePick>();
  for (const pick of picks) {
    if (!byPiece.has(pick.piece)) byPiece.set(pick.piece, pick);
  }
  const refs: ProductReference[] = [];
  for (const piece of REFERENCE_PRIORITY) {
    if (refs.length >= MAX_PRODUCT_REFERENCES) break;
    const pick = byPiece.get(piece);
    if (!pick) continue;
    const imageUrl = productImageUrl(pick.productId);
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
      `Copy that ${ref.pick.piece.toLowerCase()} exactly as photographed in Image ${i + 2}, ` +
      `with the same shape, colour, material, proportions, legs or base, arms or edges, pattern and distinctive details. ` +
      `Do not replace it with a similar ${ref.pick.piece.toLowerCase()}, and do not copy the background of Image ${i + 2}.`
    );
  });
  return (
    `Reference images guide this edit. Image 1 is the room photo. ` +
    `Keep the room in Image 1 exactly as it is, with the same walls, windows, doors, ceiling, camera angle and layout, and furnish that room. ` +
    lines.join(" ") +
    ` Every other named piece without a reference image must still copy its exact real product as described in words.`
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
  mode: "multi" | "single";
  fallback: boolean;
  referenceCount: number;
};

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
  multiPrompt: string;
  singlePrompt: string;
  imageUrl: string;
  aspectRatio?: string;
  refs: ProductReference[];
  deadlineMs: number;
  sleep?: (ms: number) => Promise<void>;
  log?: (message: string) => void;
};

const defaultSleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

// Submit one render and poll it to completion. When product references
// exist the multi endpoint goes first. Only an immediate submit
// rejection, a non success response or a response with no queue urls,
// falls back to the single image endpoint once. That is the validation
// and queue rejection case, where no generation has started and nothing
// has been charged. Once a request is accepted, its result stands:
// failure or timeout after acceptance never triggers a second paid
// render. The caller reserves the design once before calling this, so
// fallback never double counts the allowance either.
export async function submitRender(opts: SubmitOptions): Promise<RenderOutcome> {
  const sleep = opts.sleep || defaultSleep;
  const log = opts.log || (() => {});
  const useMulti = opts.refs.length > 0;

  const submit = async (mode: "multi" | "single") => {
    const endpoint = mode === "multi" ? MULTI_ENDPOINT : SINGLE_ENDPOINT;
    const payload =
      mode === "multi"
        ? buildMultiPayload(
            { prompt: opts.multiPrompt, imageUrl: opts.imageUrl, aspectRatio: opts.aspectRatio },
            opts.refs
          )
        : buildSinglePayload({
            prompt: opts.singlePrompt,
            imageUrl: opts.imageUrl,
            aspectRatio: opts.aspectRatio,
          });
    const res = await opts.fetchFn(endpoint, {
      method: "POST",
      headers: opts.headers,
      body: JSON.stringify(payload),
    });
    if (!res.ok) return null;
    let json: any = null;
    try {
      json = await res.json();
    } catch {
      return null;
    }
    if (!json?.status_url || !json?.response_url) return null;
    return { statusUrl: json.status_url as string, responseUrl: json.response_url as string };
  };

  let mode: "multi" | "single" = useMulti ? "multi" : "single";
  let fallback = false;
  let queue = await submit(mode);
  if (!queue && mode === "multi") {
    // Immediate rejection before generation. Safe to fall back once.
    log(`[render] mode=multi rejected at submit refs=${opts.refs.length}, falling back to single`);
    mode = "single";
    fallback = true;
    queue = await submit("single");
  }
  if (!queue) {
    throw new RenderServiceError(
      "The design service could not start this design. Please try again.",
      502
    );
  }
  log(`[render] mode=${mode} refs=${mode === "multi" ? opts.refs.length : 0} fallback=${fallback}`);

  while (Date.now() < opts.deadlineMs) {
    await sleep(2500);
    const st = await opts.fetchFn(queue.statusUrl, { headers: opts.headers });
    const sj = await st.json();
    if (sj.status === "COMPLETED") {
      const out = await opts.fetchFn(queue.responseUrl, { headers: opts.headers });
      const oj = await out.json();
      const url = oj?.images?.[0]?.url || oj?.image?.url || oj?.url;
      if (!url) {
        throw new RenderServiceError(
          "The design could not be made from this photo. Please try again. Your design count was given back.",
          502
        );
      }
      return {
        imageUrl: url,
        width: Number(oj?.images?.[0]?.width) || 0,
        height: Number(oj?.images?.[0]?.height) || 0,
        mode,
        fallback,
        referenceCount: mode === "multi" ? opts.refs.length : 0,
      };
    }
    if (sj.status === "FAILED") {
      throw new RenderServiceError(
        "The design could not be made from this photo. Please try again. Your design count was given back.",
        502
      );
    }
  }
  throw new RenderServiceError(
    "The design took too long. Please try again. Your design count was given back.",
    504
  );
}
