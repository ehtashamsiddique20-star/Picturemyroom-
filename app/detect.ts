// Server side hotspot detection, shared by the render route and the
// dedicated detect route.
//
// Tash live test, 2026-12-30: Seedream designs mostly showed the exact
// planned products, but no numbers appeared on the picture. The old
// pipeline fired eight parallel Florence calls at a large 2K PNG, gave
// each call up to 25 seconds, then spent what was left on alternate
// phrases one after another. One slow queue could therefore use the
// whole budget before any box came back, and a single transient submit
// or poll failure silently became "not found".
//
// The pipeline now starts with one broad labelled furniture call, then
// asks per piece only for what is still missing, then tries alternate
// wordings, then one last broad call. Every stage gets a bounded share
// of the deadline, transient failures retry once, and boxes the strict
// plausibility rules reject can still be used when the detector clearly
// returned that piece (see fallbackBox in shop-logic).
import {
  PIECE_ORDER,
  assignBroadBoxes,
  bestBox,
  detectionPhrases,
  fallbackBox,
  genericPhrase,
  parseFlorenceBoxes,
  selectHotspots,
  type DetectionCandidate,
  type LabelledBox,
  type PlanPickInput,
} from "./shop-logic.ts";

// Design images come from fal model outputs. Flux returns fal.media
// URLs and Seedream returns v3b.fal.media URLs, both covered below.
// fal also serves some outputs from its own storage bucket. Anything
// else is refused so the detect route cannot be used as a general
// detector for arbitrary pictures. HTTPS only, no embedded credentials.
export function isAllowedDesignImageUrl(value: string): boolean {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return false;
  }
  if (url.protocol !== "https:" || url.username || url.password) return false;
  const host = url.hostname.toLowerCase();
  if (/(^|\.)fal\.media$/.test(host)) return true;
  if (/(^|\.)fal\.ai$/.test(host)) return true;
  if (/(^|\.)fal\.run$/.test(host)) return true;
  if (host === "storage.googleapis.com" && /^\/(falserverless|fal-media|fal)\//.test(url.pathname))
    return true;
  return false;
}

type FetchFn = (url: string, init?: any) => Promise<any>;

export type DetectOptions = {
  fetchFn?: FetchFn;
  sleep?: (ms: number) => Promise<void>;
  now?: () => number;
  log?: (message: string) => void;
};

const defaultSleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

// Florence status checks are cheap. A 350ms poll notices completion
// sooner than the old fixed 600ms sleep without adding model calls.
export const DETECT_POLL_MS = 350;

async function detectBoxes(
  imageUrl: string,
  phrase: string,
  piece: string,
  headers: Record<string, string>,
  callDeadline: number,
  imgW: number,
  imgH: number,
  opts: Required<DetectOptions>
): Promise<LabelledBox[]> {
  const { fetchFn, sleep, now, log } = opts;
  // One retry for a transient submit failure. A rejected phrase or a
  // bad image will fail the same way twice, so only 429, 5xx and
  // network errors retry.
  let statusUrl = "";
  let responseUrl = "";
  for (let attempt = 0; attempt < 2 && !statusUrl; attempt++) {
    if (now() >= callDeadline - 500) return [];
    try {
      const submit = await fetchFn(
        "https://queue.fal.run/fal-ai/florence-2-large/open-vocabulary-detection",
        {
          method: "POST",
          headers,
          body: JSON.stringify({ image_url: imageUrl, text_input: phrase }),
        }
      );
      if (!submit.ok) {
        log(`[detect] submit failed status=${submit.status} piece=${piece} attempt=${attempt + 1}`);
        if ((submit.status === 429 || submit.status >= 500) && attempt === 0) {
          await sleep(450);
          continue;
        }
        return [];
      }
      const submitted = await submit.json().catch(() => null);
      statusUrl = submitted?.status_url || "";
      responseUrl = submitted?.response_url || "";
      if (!statusUrl || !responseUrl) {
        log(`[detect] submit missing queue urls piece=${piece}`);
        return [];
      }
    } catch {
      log(`[detect] submit network error piece=${piece} attempt=${attempt + 1}`);
      if (attempt === 0) {
        await sleep(450);
        continue;
      }
      return [];
    }
  }

  while (now() < callDeadline) {
    await sleep(DETECT_POLL_MS);
    let sj: any = null;
    try {
      const st = await fetchFn(statusUrl, { headers });
      if (!st.ok) continue;
      sj = await st.json().catch(() => null);
    } catch {
      continue;
    }
    if (sj?.status === "FAILED" || sj?.status === "ERROR") {
      log(`[detect] queue failed piece=${piece}`);
      return [];
    }
    if (sj?.status !== "COMPLETED") continue;
    // Result fetch gets its own small retry loop. The work is done at
    // this point, so losing it to one network blip is wasteful.
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const out = await fetchFn(responseUrl, { headers });
        if (!out.ok) {
          await sleep(DETECT_POLL_MS);
          continue;
        }
        const oj = await out.json().catch(() => null);
        if (!oj) return [];
        return parseFlorenceBoxes(oj, piece, imgW, imgH);
      } catch {
        await sleep(DETECT_POLL_MS);
      }
    }
    log(`[detect] result fetch failed piece=${piece}`);
    return [];
  }
  log(`[detect] timed out piece=${piece}`);
  return [];
}

export async function detectHotspots(
  imageUrl: string,
  picks: PlanPickInput[],
  falKey: string,
  hardDeadline: number,
  imgW = 0,
  imgH = 0,
  options: DetectOptions = {}
) {
  const opts: Required<DetectOptions> = {
    fetchFn: options.fetchFn || fetch,
    sleep: options.sleep || defaultSleep,
    now: options.now || Date.now,
    log: options.log || ((message: string) => console.log(message)),
  };
  const headers = {
    Authorization: `Key ${falKey}`,
    "Content-Type": "application/json",
  };
  const planned = picks.filter((p) => PIECE_ORDER.includes(p.piece));
  const targets: PlanPickInput[] = planned.length ? planned : PIECE_ORDER.map((piece) => ({ piece }));
  const detectStartedAt = opts.now();
  const found = new Map<string, DetectionCandidate>();
  const remaining = () => Math.max(0, hardDeadline - opts.now());
  const missing = () => targets.filter((p) => !found.has(p.piece));

  const record = (pick: PlanPickInput, boxes: LabelledBox[]) => {
    if (found.has(pick.piece) || !boxes.length) return;
    const best = bestBox(pick.piece, boxes) || fallbackBox(pick.piece, boxes);
    if (best) found.set(pick.piece, { ...best, productId: pick.productId });
  };

  // Pass 1: one broad labelled call for every planned piece. Seedream
  // output is a large 2K PNG, so one call that can mark most pieces is
  // far more reliable than eight parallel calls competing in the queue.
  if (remaining() > 4000) {
    const phrase = targets.map((p) => p.piece.toLowerCase()).join(", ");
    const budget = Math.min(20000, Math.max(6000, remaining() * 0.45));
    const boxes = await detectBoxes(
      imageUrl, phrase, targets[0].piece, headers,
      opts.now() + budget, imgW, imgH, opts
    );
    for (const candidate of assignBroadBoxes(boxes, targets)) {
      if (!found.has(candidate.piece)) found.set(candidate.piece, candidate);
    }
    opts.log(`[detect] pass1 broad found=${found.size} of=${targets.length} boxes=${boxes.length} elapsedMs=${opts.now() - detectStartedAt}`);
  }

  // Pass 2: one short generic phrase per missing piece, at most four
  // calls at a time so the queue is not flooded.
  const missing1 = missing();
  if (missing1.length && remaining() > 4000) {
    const budget = Math.min(18000, Math.max(5000, remaining() * 0.55));
    const deadline = opts.now() + budget;
    let index = 0;
    const worker = async () => {
      while (index < missing1.length) {
        const pick = missing1[index++];
        const boxes = await detectBoxes(
          imageUrl, genericPhrase(pick.piece), pick.piece, headers,
          deadline, imgW, imgH, opts
        );
        record(pick, boxes);
      }
    };
    await Promise.all(Array.from({ length: Math.min(4, missing1.length) }, worker));
    opts.log(`[detect] pass2 generic found=${found.size} of=${targets.length} elapsedMs=${opts.now() - detectStartedAt}`);
  }

  // Pass 3: specific and alternate wordings for pieces still missing.
  // Each phrase gets a bounded slice so one slow wording cannot starve
  // the rest, and pieces run in parallel with the same concurrency cap.
  const missing2 = missing();
  if (missing2.length && remaining() > 3500) {
    const stageDeadline = hardDeadline - 2500;
    let index = 0;
    const worker = async () => {
      while (index < missing2.length) {
        const pick = missing2[index++];
        for (const phrase of detectionPhrases(pick).slice(0, 4)) {
          if (found.has(pick.piece) || opts.now() >= stageDeadline - 1500) break;
          const slice = Math.min(9000, Math.max(3000, (stageDeadline - opts.now()) / 2));
          const boxes = await detectBoxes(
            imageUrl, phrase, pick.piece, headers,
            Math.min(stageDeadline, opts.now() + slice), imgW, imgH, opts
          );
          record(pick, boxes);
        }
      }
    };
    await Promise.all(Array.from({ length: Math.min(4, missing2.length) }, worker));
    opts.log(`[detect] pass3 alternate found=${found.size} of=${targets.length} elapsedMs=${opts.now() - detectStartedAt}`);
  }

  // Pass 4: one last broad call with plain furniture words for anything
  // left. Labels map back to planned pieces, unlabelled boxes are
  // assigned by plausibility without reusing a box.
  const missing3 = missing();
  if (missing3.length && remaining() > 3000) {
    const phrase = missing3.map((p) => genericPhrase(p.piece)).join(", ");
    const boxes = await detectBoxes(
      imageUrl, phrase, missing3[0].piece, headers,
      hardDeadline - 500, imgW, imgH, opts
    );
    for (const candidate of assignBroadBoxes(boxes, missing3)) {
      if (!found.has(candidate.piece)) found.set(candidate.piece, candidate);
    }
    opts.log(`[detect] pass4 broad found=${found.size} of=${targets.length} boxes=${boxes.length} elapsedMs=${opts.now() - detectStartedAt}`);
  }

  opts.log(
    `[detect] complete found=${found.size} of=${targets.length} totalMs=${opts.now() - detectStartedAt}`
  );
  return selectHotspots(
    Array.from(found.values()),
    targets.map((pick) => pick.piece)
  );
}
