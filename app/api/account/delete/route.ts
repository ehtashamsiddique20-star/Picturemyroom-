import { NextRequest, NextResponse } from "next/server";
import { getServiceClient } from "../../../guardrails";

export const dynamic = "force-dynamic";

// Account deletion for the website and Android app. The signed in user
// proves identity with their Supabase access token. Only that account
// can be deleted. Saved rooms on a device are removed by the app.
export async function POST(req: NextRequest) {
  const auth = req.headers.get("authorization") || "";
  const token = auth.toLowerCase().startsWith("bearer ") ? auth.slice(7).trim() : "";
  if (!token) return NextResponse.json({ error: "Please sign in first, then delete your account." }, { status: 401 });
  const sb = getServiceClient();
  if (!sb) return NextResponse.json({ error: "Account deletion is paused. Email contact@picturemyroom.com and we will delete your account for you." }, { status: 503 });
  const { data, error } = await sb.auth.getUser(token);
  if (error || !data.user) return NextResponse.json({ error: "Your sign in has expired. Please sign in again." }, { status: 401 });
  const userId = data.user.id;
  // Remove plan and usage rows tied to this account where tables exist.
  await sb.from("subscriptions").delete().eq("user_id", userId);
  await sb.from("projects").delete().eq("user_id", userId);
  const { error: delError } = await sb.auth.admin.deleteUser(userId);
  if (delError) return NextResponse.json({ error: "Account deletion did not finish. Email contact@picturemyroom.com and we will delete it for you." }, { status: 500 });
  return NextResponse.json({ ok: true, message: "Your account has been deleted." });
}
