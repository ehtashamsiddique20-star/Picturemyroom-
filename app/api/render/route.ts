import { NextRequest, NextResponse } from "next/server";

// Redesign a room photo via the owner's fal.ai account (FAL_KEY, server-side only).
// Uses FLUX Kontext (image editing): the render keeps the room in the photo and
// restyles it. Polls the queue with a hard cap so a request never hangs.
export async function POST(req: NextRequest) {
  const { prompt, imageUrl } = await req.json();
  const key = process.env.FAL_KEY;
  if (!key) return NextResponse.json({ error: "FAL_KEY not configured" }, { status: 500 });
  if (!prompt || !imageUrl)
    return NextResponse.json({ error: "prompt and imageUrl are required" }, { status: 400 });

  const headers = { Authorization: `Key ${key}`, "Content-Type": "application/json" };
  const deadline = Date.now() + 55000;
  try {
    const submit = await fetch("https://queue.fal.run/fal-ai/flux-pro/kontext", {
      method: "POST",
      headers,
      body: JSON.stringify({ prompt, image_urls: [imageUrl] }),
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
        const url = oj?.images?.[0]?.url;
        if (!url) return NextResponse.json({ error: "fal returned no image" }, { status: 502 });
        return NextResponse.json({ image: url });
      }
      if (sj.status === "FAILED")
        return NextResponse.json({ error: "fal could not render this photo" }, { status: 502 });
    }
    return NextResponse.json({ error: "Render timed out — please try again" }, { status: 504 });
  } catch {
    return NextResponse.json({ error: "Could not reach fal.ai" }, { status: 502 });
  }
}
