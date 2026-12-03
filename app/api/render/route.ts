import { NextRequest, NextResponse } from "next/server";

// Allow up to 60s: the render poll below caps at ~55s.
export const maxDuration = 60;

// Map a detected label to one of the shop's canonical pieces.
function canonicalPiece(label: string): string | null {
  const l = label.toLowerCase();
  if (l.includes("sofa") || l.includes("couch")) return "Sofa";
  if (l.includes("coffee table")) return "Coffee table";
  if (l.includes("side table") || l.includes("end table")) return "Side table";
  if (l.includes("floor lamp")) return "Floor lamp";
  if (l.includes("table lamp") || l.includes("lamp")) return "Table lamp";
  if (l.includes("armchair") || l.includes("chair")) return "Armchair";
  if (l.includes("rug") || l.includes("carpet")) return "Rug";
  if (l.includes("picture") || l.includes("painting") || l.includes("wall art") || l.includes("frame")) return "Wall art";
  if (l.includes("curtain")) return "Curtains";
  if (l.includes("plant")) return "Plant";
  if (l.includes("bookshelf") || l.includes("bookcase") || l.includes("shelf")) return "Bookshelf";
  if (l.includes("tv stand") || l.includes("television") || l.includes("tv")) return "TV stand";
  return null;
}

// Find the furniture in the finished design (Florence-2 open-vocabulary
// detection on the owner's fal account) and return numbered hotspots as
// percentage positions on the image. Fail-soft: any problem returns [] and
// the design itself is never blocked by detection.
async function detectHotspots(imageUrl: string, headers: Record<string, string>, hardDeadline: number) {
  try {
    const submit = await fetch("https://queue.fal.run/fal-ai/florence-2-large/open-vocabulary-detection", {
      method: "POST",
      headers,
      body: JSON.stringify({
        image_url: imageUrl,
        text_input:
          "sofa, armchair, coffee table, side table, rug, floor lamp, table lamp, wall art, picture frame, curtains, plant, bookshelf, tv stand",
      }),
    });
    if (!submit.ok) return [];
    const { status_url, response_url } = await submit.json();
    const deadline = Math.min(Date.now() + 25000, hardDeadline);
    while (Date.now() < deadline) {
      await new Promise((r) => setTimeout(r, 2000));
      const st = await fetch(status_url, { headers });
      const sj = await st.json();
      if (sj.status === "FAILED") return [];
      if (sj.status !== "COMPLETED") continue;
      const out = await fetch(response_url, { headers });
      const oj = await out.json();
      const boxes: any[] = oj?.results?.bboxes || [];
      if (!boxes.length) return [];
      let W = Number(oj?.image?.width) || 0;
      let H = Number(oj?.image?.height) || 0;
      if (!W || !H) {
        const maxC = Math.max(...boxes.map((b) => Math.max(b.x + b.w, b.y + b.h)));
        if (maxC <= 1000) { W = 1000; H = 1000; } else return [];
      }
      const best = new Map<string, { piece: string; x: number; y: number; area: number }>();
      for (const b of boxes) {
        const piece = canonicalPiece(String(b.label || ""));
        if (!piece) continue;
        const area = (Number(b.w) || 0) * (Number(b.h) || 0);
        const prev = best.get(piece);
        if (prev && prev.area >= area) continue;
        const cx = ((Number(b.x) + Number(b.w) / 2) / W) * 100;
        const cy = ((Number(b.y) + Number(b.h) / 2) / H) * 100;
        best.set(piece, {
          piece,
          x: Math.min(96, Math.max(4, Math.round(cx))),
          y: Math.min(96, Math.max(4, Math.round(cy))),
          area,
        });
      }
      return Array.from(best.values())
        .sort((a, b) => b.area - a.area)
        .slice(0, 8)
        .map((h, i) => ({ n: i + 1, piece: h.piece, x: h.x, y: h.y }));
    }
    return [];
  } catch {
    return [];
  }
}

// Redesign a room photo via the owner's fal.ai account (FAL_KEY, server-side only).
// Uses FLUX Kontext (image editing): the render keeps the room in the photo and
// restyles it. Polls the queue with a hard cap so a request never hangs.
// NOTE: fal-ai/flux-pro/kontext takes a single "image_url" (NOT "image_urls") —
// sending the plural field makes fal complete instantly with a validation
// error and no image.
export async function POST(req: NextRequest) {
  let body: any;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "That request could not be read — please try again." }, { status: 400 });
  }
  const { prompt, imageUrl } = body ?? {};
  const key = process.env.FAL_KEY;
  if (!key) return NextResponse.json({ error: "The design service is not configured yet." }, { status: 500 });
  if (!prompt || !imageUrl)
    return NextResponse.json({ error: "prompt and imageUrl are required" }, { status: 400 });
  if (typeof imageUrl === "string" && imageUrl.length > 6000000)
    return NextResponse.json({ error: "That photo is too large — please use a smaller photo." }, { status: 413 });

  const headers = { Authorization: `Key ${key}`, "Content-Type": "application/json" };
  const deadline = Date.now() + 55000;
  try {
    const submit = await fetch("https://queue.fal.run/fal-ai/flux-pro/kontext", {
      method: "POST",
      headers,
      body: JSON.stringify({ prompt, image_url: imageUrl, output_format: "jpeg" }),
    });
    if (!submit.ok)
      return NextResponse.json({ error: `fal rejected the request (${submit.status})` }, { status: 502 });
    const { status_url, response_url } = await submit.json();

    while (Date.now() < deadline) {
      await new Promise((r) => setTimeout(r, 2500));
      const st = await fetch(status_url, { headers });
      const sj = await st.json();
      if (sj.status === "COMPLETED") {
        const out = await fetch(response_url, { headers });
        const oj = await out.json();
        const url = oj?.images?.[0]?.url || oj?.image?.url || oj?.url;
        if (!url) {
          const detail =
            (Array.isArray(oj?.detail) && oj.detail[0]?.msg) || oj?.detail || oj?.error || "";
          return NextResponse.json(
            { error: `fal could not render this photo${detail ? ` (${String(detail).slice(0, 120)})` : ""} — please try again.` },
            { status: 502 }
          );
        }
        const hotspots = Date.now() < deadline - 4000 ? await detectHotspots(url, headers, deadline + 2000) : [];
        return NextResponse.json({ image: url, hotspots });
      }
      if (sj.status === "FAILED")
        return NextResponse.json({ error: "fal could not render this photo — please try again." }, { status: 502 });
    }
    return NextResponse.json({ error: "The design took too long — please try again." }, { status: 504 });
  } catch {
    return NextResponse.json({ error: "Could not reach the design service — please try again." }, { status: 502 });
  }
}
