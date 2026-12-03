import { NextRequest, NextResponse } from "next/server";

// Design render via the owner's fal.ai account (FAL_KEY, server-side only).
export async function POST(req: NextRequest) {
  const { prompt, imageUrl } = await req.json();
  const key = process.env.FAL_KEY;
  if (!key) return NextResponse.json({ error: "FAL_KEY not configured" }, { status: 500 });

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 60000);
  try {
    const res = await fetch("https://queue.fal.run/fal-ai/flux/dev", {
      method: "POST",
      headers: { Authorization: `Key ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ prompt, image_url: imageUrl }),
      signal: controller.signal,
    });
    const data = await res.json();
    return NextResponse.json(data, { status: res.status });
  } catch (e: any) {
    return NextResponse.json(
      { error: e?.name === "AbortError" ? "fal.ai timed out" : "Could not reach fal.ai" },
      { status: 502 }
    );
  } finally {
    clearTimeout(timeout);
  }
}
