import { NextRequest, NextResponse } from "next/server";
import {
  PIECE_ORDER,
  bestBox,
  detectionPhrases,
  renderGuidance,
  selectHotspots,
  type DetectionBox,
  type DetectionCandidate,
  type PlanPickInput,
} from "../../shop-logic";
import { finishDesign, reserveDesign } from "../../guardrails";
import { styleDefinition, stylePrompt, transformationPrompt } from "../../style-definitions";
import catalogue from "../../../data/products.json";

// Allow up to 60s: the render poll below caps at ~55s.
export const maxDuration = 60;

// Detection tries several phrases per planned piece, most specific
// first, and keeps the strongest plausible box. Boxes are scored for
// plausibility in shop-logic. An implausible box is rejected and that
// piece gets no dot, rather than a number on the wrong item. Its planned
// number stays in the shopping list below with a tap to shop note, so
// picture numbers and list numbers always match.
async function detectBoxes(
  imageUrl: string,
  phrase: string,
  headers: Record<string, string>,
  hardDeadline: number,
  imgW: number,
  imgH: number
): Promise<DetectionBox[]> {
  try {
    const submit = await fetch("https://queue.fal.run/fal-ai/florence-2-large/open-vocabulary-detection", {
      method: "POST",
      headers,
      body: JSON.stringify({ image_url: imageUrl, text_input: phrase }),
    });
    if (!submit.ok) return [];
    const { status_url, response_url } = await submit.json();
    const deadline = Math.min(Date.now() + 20000, hardDeadline);
    while (Date.now() < deadline) {
      await new Promise((r) => setTimeout(r, 1500));
      const st = await fetch(status_url, { headers });
      const sj = await st.json();
      if (sj.status === "FAILED") return [];
      if (sj.status !== "COMPLETED") continue;
      const out = await fetch(response_url, { headers });
      const oj = await out.json();
      const boxes: any[] = oj?.results?.bboxes || [];
      if (!boxes.length) return [];
      // Boxes are in the original image pixel space. The annotated image
      // fal returns is downscaled, so the render dimensions are used.
      let W = imgW || Number(oj?.image?.width) || 0;
      let H = imgH || Number(oj?.image?.height) || 0;
      if (!W || !H) {
        const maxC = Math.max(...boxes.map((b) => Math.max(Number(b.x) + Number(b.w), Number(b.y) + Number(b.h))));
        if (maxC <= 1000) { W = 1000; H = 1000; } else return [];
      }
      const pct = (v: number) => Math.round(v * 10) / 10;
      return boxes
        .map((b) => ({
          bx: pct((Number(b.x) / W) * 100),
          by: pct((Number(b.y) / H) * 100),
          bw: pct((Number(b.w) / W) * 100),
          bh: pct((Number(b.h) / H) * 100),
        }))
        .filter((b) => [b.bx, b.by, b.bw, b.bh].every((v) => Number.isFinite(v)));
    }
    return [];
  } catch {
    return [];
  }
}

async function detectPiece(
  imageUrl: string,
  pick: PlanPickInput,
  headers: Record<string, string>,
  hardDeadline: number,
  imgW: number,
  imgH: number
): Promise<DetectionCandidate | null> {
  let found: DetectionCandidate | null = null;
  for (const phrase of detectionPhrases(pick)) {
    if (Date.now() >= hardDeadline - 2500) break;
    const candidate = bestBox(
      pick.piece,
      await detectBoxes(imageUrl, phrase, headers, hardDeadline, imgW, imgH)
    );
    if (candidate && (!found || candidate.score > found.score)) found = candidate;
    // A strong plausible box is enough. Weaker finds keep trying other
    // wordings, which is how pieces that were missed get their dot.
    if (found && found.score >= 3.4) break;
  }
  return found ? { ...found, productId: pick.productId } : null;
}

// Find each planned piece in the finished design. Every hotspot carries
// the planned productId, so tapping the number opens that exact product.
// Fail soft: any problem returns fewer dots, never wrong dots, and the
// design itself is never blocked by detection.
async function detectHotspots(
  imageUrl: string,
  picks: PlanPickInput[],
  headers: Record<string, string>,
  hardDeadline: number,
  imgW: number,
  imgH: number
) {
  const planned = picks.filter((p) => PIECE_ORDER.includes(p.piece));
  const targets = planned.length ? planned : PIECE_ORDER.map((piece) => ({ piece }));
  const found = await Promise.all(
    targets.map((pick) => detectPiece(imageUrl, pick, headers, hardDeadline, imgW, imgH))
  );
  return selectHotspots(
    found.filter((c): c is DetectionCandidate => c !== null),
    targets.map((pick) => pick.piece)
  );
}

// Redesign a room photo via the owner's fal.ai account (FAL_KEY, server-side only).
// Uses FLUX Kontext (image editing): the render keeps the room in the photo and
// restyles it. Polls the queue with a hard cap so a request never hangs.
// NOTE: fal-ai/flux-pro/kontext takes a single "image_url" (NOT "image_urls").
// Sending the plural field makes fal complete instantly with a validation
// error and no image.
export async function POST(req: NextRequest) {
  let body: any;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "That request could not be read. Please try again." }, { status: 400 });
  }
  const { prompt, imageUrl, picks, deviceId, style, roomType, budget, currency } = body ?? {};
  const key = process.env.FAL_KEY;
  if (!key) return NextResponse.json({ error: "The design service is not configured yet." }, { status: 500 });
  if (typeof prompt !== "string" || !prompt.trim() || prompt.length > 4000)
    return NextResponse.json({ error: "That design request could not be read. Please try again." }, { status: 400 });
  if (typeof imageUrl !== "string" || !imageUrl)
    return NextResponse.json({ error: "Please add a room photo first." }, { status: 400 });
  const isDataImage = /^data:image\/(jpeg|jpg|png|webp);base64,/i.test(imageUrl);
  const isHttpsImage = /^https:\/\//i.test(imageUrl);
  if (!isDataImage && !isHttpsImage)
    return NextResponse.json({ error: "That photo could not be read. Please try a different photo." }, { status: 400 });
  if (imageUrl.length > 6000000)
    return NextResponse.json({ error: "That photo is too large. Please use a smaller photo." }, { status: 413 });

  // Catalogue guidance: each planned real product is named with its
  // colour, material and shape traits and a placement rule, so the
  // pictured item matches the product the tap will open. Exactly one of
  // each planned piece is requested, with no extra competing pieces.
  // Picks are checked against the real catalogue on the server. A pick
  // whose product id is not in the catalogue, whose piece does not
  // match that product, or which is confirmed unavailable, is dropped,
  // and the name, look and colour always come from the catalogue
  // record. That way a numbered dot can only ever open a real planned
  // product that can still be bought, never an invented or dead one,
  // and each piece appears once.
  const catalogueById = new Map(
    (catalogue as any[])
      .filter((p) => p.available !== false)
      .map((p) => [String(p.id), p])
  );
  const seenPieces = new Set<string>();
  const validPicks: PlanPickInput[] = Array.isArray(picks)
    ? picks
        .filter((p: any) => p && typeof p.piece === "string" && PIECE_ORDER.includes(p.piece))
        .map((p: any): PlanPickInput | null => {
          const product =
            typeof p.productId === "string" ? catalogueById.get(p.productId) : undefined;
          if (!product || product.piece !== p.piece) return null;
          if (seenPieces.has(p.piece)) return null;
          seenPieces.add(p.piece);
          return {
            piece: product.piece,
            productId: String(product.id),
            name: product.name,
            look: product.look,
            colour: product.colour,
          };
        })
        .filter((p): p is PlanPickInput => p !== null)
        .slice(0, PIECE_ORDER.length)
    : [];
  let fullPrompt = prompt;
  // Strong style identity, added on the server so every client gets it.
  // Naming the style alone produced near identical rooms across styles.
  // The identity block spells out palette, materials, shapes, textiles,
  // lighting and decor, and bans the traits of other styles. Surfaces,
  // room type and budget tier are added too, so walls, floor and
  // curtains change and a bedroom never becomes a living room set.
  const styleName = typeof style === "string" && styleDefinition(style) ? style : "";
  const roomName = typeof roomType === "string" && roomType.length <= 40 ? roomType : "Living room";
  const budgetNum =
    typeof budget === "number" && Number.isFinite(budget) && budget > 0 && budget <= 100000
      ? budget
      : null;
  const currencyName = currency === "USD" ? "USD" : "CAD";
  if (styleName) {
    fullPrompt = `${fullPrompt} ${stylePrompt(styleName)} ${transformationPrompt(styleName, roomName, budgetNum, currencyName)}`;
  }
  if (validPicks.length) {
    const lines = validPicks.map((p) => renderGuidance(p));
    fullPrompt =
      `${fullPrompt} Furnish with exactly these shoppable pieces and no others of their kind. ` +
      `Do not add a second sofa, armchair, table, lamp, rug, artwork or curtains beyond the ones named here. ` +
      `Each named piece must copy the exact real product described, with no similar substitute. ` +
      lines.join(" ");
  }

  // Budget guardrail. Reserve before any paid fal.ai call. This enforces
  // the 30 a day global cap and the exact plan allowance, and fails closed
  // if the counter store cannot be reached.
  const reservation = await reserveDesign(req, deviceId);
  if (!reservation.ok) {
    return NextResponse.json(
      { error: reservation.error, code: reservation.code, usage: reservation.usage },
      { status: reservation.status }
    );
  }
  const reservationId = reservation.reservationId;
  const fail = async (error: string, status: number) => {
    await finishDesign(reservationId, "released");
    return NextResponse.json({ error, usage: reservation.usage }, { status });
  };

  const headers = { Authorization: `Key ${key}`, "Content-Type": "application/json" };
  const deadline = Date.now() + 55000;
  try {
    const submit = await fetch("https://queue.fal.run/fal-ai/flux-pro/kontext", {
      method: "POST",
      headers,
      body: JSON.stringify({ prompt: fullPrompt, image_url: imageUrl, output_format: "jpeg" }),
    });
    if (!submit.ok)
      return fail(`The design service could not start this design. Please try again.`, 502);
    const { status_url, response_url } = await submit.json();

    while (Date.now() < deadline) {
      await new Promise((r) => setTimeout(r, 2500));
      const st = await fetch(status_url, { headers });
      const sj = await st.json();
      if (sj.status === "COMPLETED") {
        const out = await fetch(response_url, { headers });
        const oj = await out.json();
        const url = oj?.images?.[0]?.url || oj?.image?.url || oj?.url;
        const imgW = Number(oj?.images?.[0]?.width) || 0;
        const imgH = Number(oj?.images?.[0]?.height) || 0;
        if (!url) {
          return fail("The design could not be made from this photo. Please try again. Your design count was given back.", 502);
        }
        const hotspots = Date.now() < deadline - 4000 ? await detectHotspots(url, validPicks, headers, deadline + 2000, imgW, imgH) : [];
        await finishDesign(reservationId, "completed");
        return NextResponse.json({ image: url, hotspots, usage: reservation.usage });
      }
      if (sj.status === "FAILED")
        return fail("The design could not be made from this photo. Please try again. Your design count was given back.", 502);
    }
    return fail("The design took too long. Please try again. Your design count was given back.", 504);
  } catch {
    return fail("Could not reach the design service. Please try again. Your design count was given back.", 502);
  }
}
