// Server side hotspot detection, shared by the render route and the
// dedicated detect route. Detection used to run inside the render
// request with only a few seconds left before the function deadline,
// so the queue polling timed out and no numbers showed on the picture.
// It now runs as its own step with a full time budget, in three passes:
// generic phrase per piece, specific phrases for pieces still missing,
// then one broad labelled furniture call for anything left.
import {
  PIECE_ORDER,
  assignBroadBoxes,
  bestBox,
  detectionPhrases,
  genericPhrase,
  parseFlorenceBoxes,
  selectHotspots,
  type DetectionCandidate,
  type LabelledBox,
  type PlanPickInput,
} from "./shop-logic";

async function detectBoxes(
  imageUrl: string,
  phrase: string,
  piece: string,
  headers: Record<string, string>,
  hardDeadline: number,
  imgW: number,
  imgH: number
): Promise<LabelledBox[]> {
  try {
    const submit = await fetch(
      "https://queue.fal.run/fal-ai/florence-2-large/open-vocabulary-detection",
      {
        method: "POST",
        headers,
        body: JSON.stringify({ image_url: imageUrl, text_input: phrase }),
      }
    );
    if (!submit.ok) {
      console.log(`[detect] submit failed status=${submit.status} piece=${piece}`);
      return [];
    }
    const { status_url, response_url } = await submit.json();
    if (!status_url || !response_url) return [];
    const deadline = Math.min(Date.now() + 25000, hardDeadline);
    while (Date.now() < deadline) {
      await new Promise((r) => setTimeout(r, 700));
      const st = await fetch(status_url, { headers });
      const sj = await st.json();
      if (sj.status === "FAILED") return [];
      if (sj.status !== "COMPLETED") continue;
      const out = await fetch(response_url, { headers });
      const oj = await out.json();
      return parseFlorenceBoxes(oj, piece, imgW, imgH);
    }
    console.log(`[detect] timed out piece=${piece}`);
    return [];
  } catch {
    return [];
  }
}

export async function detectHotspots(
  imageUrl: string,
  picks: PlanPickInput[],
  falKey: string,
  hardDeadline: number,
  imgW = 0,
  imgH = 0
) {
  const headers = {
    Authorization: `Key ${falKey}`,
    "Content-Type": "application/json",
  };
  const planned = picks.filter((p) => PIECE_ORDER.includes(p.piece));
  const targets: PlanPickInput[] = planned.length ? planned : PIECE_ORDER.map((piece) => ({ piece }));
  const found = new Map<string, DetectionCandidate>();

  // Pass 1: one short generic phrase per piece, all in parallel. Short
  // object names are what open vocabulary detection handles best.
  await Promise.all(
    targets.map(async (pick) => {
      const boxes = await detectBoxes(
        imageUrl, genericPhrase(pick.piece), pick.piece, headers, hardDeadline, imgW, imgH
      );
      const best = bestBox(pick.piece, boxes);
      if (best) found.set(pick.piece, { ...best, productId: pick.productId });
    })
  );
  console.log(`[detect] pass1 found=${found.size} of=${targets.length}`);

  // Pass 2: specific and alternate wordings for pieces still missing.
  const missing1 = targets.filter((p) => !found.has(p.piece));
  if (missing1.length && Date.now() < hardDeadline - 3000) {
    await Promise.all(
      missing1.map(async (pick) => {
        for (const phrase of detectionPhrases(pick).slice(0, 4)) {
          if (Date.now() >= hardDeadline - 2500) break;
          const boxes = await detectBoxes(
            imageUrl, phrase, pick.piece, headers, hardDeadline, imgW, imgH
          );
          const best = bestBox(pick.piece, boxes);
          if (best) {
            found.set(pick.piece, { ...best, productId: pick.productId });
            break;
          }
        }
      })
    );
    console.log(`[detect] pass2 found=${found.size} of=${targets.length}`);
  }

  // Pass 3: one broad labelled call for anything still missing.
  const missing2 = targets.filter((p) => !found.has(p.piece));
  if (missing2.length && Date.now() < hardDeadline - 3000) {
    const phrase = missing2.map((p) => p.piece.toLowerCase()).join(", ");
    const boxes = await detectBoxes(
      imageUrl, phrase, missing2[0].piece, headers, hardDeadline, imgW, imgH
    );
    for (const candidate of assignBroadBoxes(boxes, missing2)) {
      if (!found.has(candidate.piece)) found.set(candidate.piece, candidate);
    }
    console.log(`[detect] pass3 found=${found.size} of=${targets.length} broadBoxes=${boxes.length}`);
  }

  return selectHotspots(
    Array.from(found.values()),
    targets.map((pick) => pick.piece)
  );
}
