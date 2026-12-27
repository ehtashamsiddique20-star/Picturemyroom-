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
  now?: () => number;
  log?: (message: string) => void;
};

const defaultSleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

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

  const attempt = async (
    mode: "multi" | "single",
    attemptDeadlineMs: number
  ): Promise<RenderOutcome> => {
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
    log(`[render] mode=${mode} stage=submit status=accepted refs=${mode === "multi" ? opts.refs.length : 0}`);

    while (now() < attemptDeadlineMs) {
      await sleep(Math.min(2500, Math.max(0, attemptDeadlineMs - now())));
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
        return {
          imageUrl: url,
          width: Number(oj?.images?.[0]?.width) || 0,
          height: Number(oj?.images?.[0]?.height) || 0,
          mode,
          fallback: false,
          referenceCount: mode === "multi" ? opts.refs.length : 0,
        };
      }
      if (sj?.status === "FAILED" || sj?.status === "ERROR") {
        throw new RenderAttemptError("poll", sj.status, sanitiseDetail(sj));
      }
    }
    throw new RenderAttemptError("timeout", "deadline");
  };

  if (!useMulti) {
    try {
      const outcome = await attempt("single", opts.deadlineMs);
      log(`[render] mode=single refs=0 fallback=false`);
      return outcome;
    } catch (err) {
      const e = err as RenderAttemptError;
      log(`[render] mode=single stage=${e.stage || "unknown"} status=${e.status || "error"}${e.detail ? ` detail=${e.detail}` : ""}`);
      throw finalError(e);
    }
  }

  // Multi gets about half the budget, so a slow multi failure or
  // timeout still leaves the single fallback time to succeed.
  const multiDeadline =
    startedAt + Math.floor((opts.deadlineMs - startedAt) / 2);
  try {
    const outcome = await attempt("multi", multiDeadline);
    log(`[render] mode=multi refs=${opts.refs.length} fallback=false`);
    return outcome;
  } catch (err) {
    const e = err as RenderAttemptError;
    log(
      `[render] mode=multi stage=${e.stage || "unknown"} status=${e.status || "error"} refs=${opts.refs.length}` +
        `${e.detail ? ` detail=${e.detail}` : ""}, falling back to single`
    );
  }

  try {
    const outcome = await attempt("single", opts.deadlineMs);
    log(`[render] mode=single refs=0 fallback=true`);
    return { ...outcome, fallback: true, referenceCount: 0 };
  } catch (err) {
    const e = err as RenderAttemptError;
    log(`[render] mode=single stage=${e.stage || "unknown"} status=${e.status || "error"} fallback=true${e.detail ? ` detail=${e.detail}` : ""}`);
    throw finalError(e);
  }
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
