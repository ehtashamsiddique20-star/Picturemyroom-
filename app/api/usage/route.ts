import { NextRequest, NextResponse } from "next/server";
import { getUsage } from "../../guardrails";

export const dynamic = "force-dynamic";

// Remaining designs for the Studio. Signed in users send their Supabase
// access token. Trial visitors send a device id header. No paid call here.
export async function GET(req: NextRequest) {
  const usage = await getUsage(req);
  if (!usage) {
    return NextResponse.json(
      { error: "Design counts are paused for a short safety check." },
      { status: 503 }
    );
  }
  return NextResponse.json({ usage });
}
