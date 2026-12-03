import { NextRequest, NextResponse } from "next/server";

// Allow up to 60s: the render poll below caps at ~55s.
export const maxDuration = 60;

// Redesign a room photo via the owner’s fal.ai account (FAL_KEY, server-side only).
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
        return NextResponse.json({ image: url });
      }
      if (sj.status === "FAILED")
        return NextResponse.json({ error: "fal could not render this photo — please try again." }, { status: 502 });
    }
    return NextResponse.json({ error: "The design took too long — please try again." }, { status: 504 });
  } catch {
    return NextResponse.json({ error: "Could not reach the design service — please try again." }, { status: 502 });
  }
}
