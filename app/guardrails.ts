import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { createHash } from "crypto";
import type { NextRequest } from "next/server";
import {
  GLOBAL_DAILY_CAP,
  PLAN_LIMITS,
  dayKey,
  isPaidPlanActive,
  periodKey,
  type GuardrailPlan,
} from "./guardrails-core";

export type UsageInfo = {
  plan: GuardrailPlan;
  limit: number;
  used: number;
  remaining: number;
  globalCap: number;
  globalUsed: number;
  resets: string;
};

export type ReserveResult =
  | { ok: true; reservationId: string; usage: UsageInfo }
  | { ok: false; status: number; error: string; code: string; usage?: UsageInfo };

type Identity = {
  plan: GuardrailPlan;
  keys: string[];
  periods: string[];
  limits: number[];
  userId: string | null;
  email: string | null;
  rateIdentity: string;
};

function serviceClient(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

export function getServiceClient(): SupabaseClient | null {
  return serviceClient();
}

function hash(value: string): string {
  const salt = process.env.GUARDRAIL_HASH_SALT || process.env.SUPABASE_SERVICE_ROLE_KEY || "picturemyroom";
  return createHash("sha256").update(`${salt}:${value}`).digest("hex");
}

export function clientIp(req: NextRequest): string {
  const forwarded = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || req.headers.get("x-real-ip") || req.headers.get("cf-connecting-ip") || "unknown";
}

function cleanDeviceId(value: unknown): string | null {
  return typeof value === "string" && /^[A-Za-z0-9_-]{16,80}$/.test(value) ? value : null;
}

async function resolveIdentity(
  req: NextRequest,
  deviceIdInput: unknown,
  sb: SupabaseClient
): Promise<Identity | { error: string; status: number }> {
  const auth = req.headers.get("authorization") || "";
  const token = auth.toLowerCase().startsWith("bearer ") ? auth.slice(7).trim() : "";
  if (token) {
    const { data, error } = await sb.auth.getUser(token);
    if (error || !data.user) {
      return { error: "Your sign in has expired. Please sign in again, then try your design.", status: 401 };
    }
    const userId = data.user.id;
    const email = data.user.email?.toLowerCase() || null;
    let plan: GuardrailPlan = "free";
    const { data: sub } = await sb
      .from("subscriptions")
      .select("plan,status,current_period_end")
      .or(`user_id.eq.${userId}${email ? `,email.eq.${email}` : ""}`)
      .order("updated_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (
      sub &&
      (sub.plan === "gold" || sub.plan === "premium") &&
      isPaidPlanActive(sub.status) &&
      (!sub.current_period_end || new Date(sub.current_period_end).getTime() > Date.now())
    ) {
      plan = sub.plan;
    }
    return {
      plan,
      keys: [`user:${userId}`],
      periods: [periodKey(plan)],
      limits: [PLAN_LIMITS[plan]],
      userId,
      email,
      rateIdentity: hash(`user:${userId}`),
    };
  }

  const deviceId = cleanDeviceId(deviceIdInput) || cleanDeviceId(req.headers.get("x-device-id"));
  const ip = clientIp(req);
  const keys = [`trial_ip:${hash(ip)}`];
  if (deviceId) keys.push(`trial_device:${hash(deviceId)}`);
  return {
    plan: "trial",
    keys,
    periods: keys.map(() => periodKey("trial")),
    limits: keys.map(() => PLAN_LIMITS.trial),
    userId: null,
    email: null,
    rateIdentity: hash(keys.join("|")),
  };
}

function resetsText(plan: GuardrailPlan): string {
  if (plan === "trial") return "Trial designs do not reset. Create a free account for 2 designs a week.";
  if (plan === "free") return "Your free designs reset each week.";
  return "Your paid designs reset each month, including yearly billing.";
}

function friendlyBlock(plan: GuardrailPlan, reason: string): string {
  if (reason === "global_cap") {
    return "Today's design limit for the whole site has been reached, so no new design was started and nothing was charged to the design service. Please try again tomorrow.";
  }
  if (plan === "trial") {
    return "You have used your 5 free trial designs. Create a free account for 2 designs a week, or choose Gold for 100 designs a month.";
  }
  if (plan === "free") {
    return "You have used your 2 free designs this week. They reset next week, or you can choose Gold for 100 designs a month.";
  }
  return `You have used your ${PLAN_LIMITS[plan]} designs this month. They reset next month.`;
}

async function maybeAlert(globalUsed: number) {
  const threshold = Math.ceil(GLOBAL_DAILY_CAP * 0.8);
  if (globalUsed !== threshold) return;
  console.warn(`PictureMyRoom design cap alert: ${globalUsed} of ${GLOBAL_DAILY_CAP} designs used today.`);
  const url = process.env.ADMIN_ALERT_WEBHOOK_URL;
  if (!url) return;
  try {
    await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        text: `PictureMyRoom design cap alert. ${globalUsed} of ${GLOBAL_DAILY_CAP} designs used today. No automatic top up is enabled.`,
      }),
    });
  } catch {
    console.warn("PictureMyRoom design cap alert webhook could not be reached.");
  }
}

// Reserve one design before any paid call. Fails closed: if Supabase or the
// migration is unavailable, no design starts and no API money is spent.
export async function reserveDesign(
  req: NextRequest,
  deviceIdInput: unknown
): Promise<ReserveResult> {
  const sb = serviceClient();
  if (!sb) {
    return {
      ok: false,
      status: 503,
      code: "guardrails_unavailable",
      error: "Designs are paused for a short safety check. Please try again soon.",
    };
  }
  const identity = await resolveIdentity(req, deviceIdInput, sb);
  if ("error" in identity) {
    return { ok: false, status: identity.status, code: "sign_in_expired", error: identity.error };
  }

  const rate = await sb.rpc("check_design_rate_limit", {
    p_ip_hash: hash(clientIp(req)),
    p_identity_hash: identity.rateIdentity,
  });
  if (rate.error || !rate.data) {
    return {
      ok: false,
      status: 503,
      code: "guardrails_unavailable",
      error: "Designs are paused for a short safety check. Please try again soon.",
    };
  }
  if (!rate.data.allowed) {
    return {
      ok: false,
      status: 429,
      code: "rate_limited",
      error: "That was very fast. Please wait a minute, then try your design again.",
    };
  }

  const reserved = await sb.rpc("reserve_design", {
    p_identity_keys: identity.keys,
    p_period_keys: identity.periods,
    p_limits: identity.limits,
    p_day_key: dayKey(),
    p_global_cap: GLOBAL_DAILY_CAP,
    p_plan: identity.plan,
    p_user_id: identity.userId,
    p_email: identity.email,
  });
  if (reserved.error || !reserved.data) {
    return {
      ok: false,
      status: 503,
      code: "guardrails_unavailable",
      error: "Designs are paused for a short safety check. Please try again soon.",
    };
  }
  const data = reserved.data as any;
  const usage: UsageInfo = {
    plan: identity.plan,
    limit: PLAN_LIMITS[identity.plan],
    used: Number(data.identity_used || 0),
    remaining: Number(data.remaining || 0),
    globalCap: GLOBAL_DAILY_CAP,
    globalUsed: Number(data.global_used || 0),
    resets: resetsText(identity.plan),
  };
  if (!data.allowed) {
    return {
      ok: false,
      status: 429,
      code: data.reason || "plan_limit",
      error: friendlyBlock(identity.plan, data.reason),
      usage,
    };
  }
  await maybeAlert(usage.globalUsed);
  return { ok: true, reservationId: String(data.reservation_id), usage };
}

export async function finishDesign(reservationId: string, status: "completed" | "released") {
  const sb = serviceClient();
  if (!sb || !reservationId) return;
  await sb.rpc("finish_design_reservation", {
    p_reservation_id: reservationId,
    p_status: status,
  });
}

export async function getUsage(req: NextRequest): Promise<UsageInfo | null> {
  const sb = serviceClient();
  if (!sb) return null;
  const identity = await resolveIdentity(req, req.headers.get("x-device-id"), sb);
  if ("error" in identity) return null;
  const globalQuery = await sb
    .from("design_reservations")
    .select("id", { count: "exact", head: true })
    .eq("day_key", dayKey())
    .in("status", ["reserved", "completed"]);
  if (globalQuery.error) return null;
  const globalUsed = globalQuery.count || 0;
  let used = 0;
  for (let index = 0; index < identity.keys.length; index++) {
    const { data, error } = await sb
      .from("design_reservations")
      .select("identity_keys,period_keys,status,created_at")
      .contains("identity_keys", [identity.keys[index]])
      .in("status", ["reserved", "completed"]);
    if (error || !data) return null;
    const count = data.filter((row: any) => {
      const fresh =
        row.status === "completed" ||
        Date.now() - new Date(row.created_at).getTime() < 10 * 60 * 1000;
      const keys: string[] = row.identity_keys || [];
      const periods: string[] = row.period_keys || [];
      return (
        fresh &&
        keys.some((k, i) => k === identity.keys[index] && periods[i] === identity.periods[index])
      );
    }).length;
    used = Math.max(used, count);
  }
  return {
    plan: identity.plan,
    limit: PLAN_LIMITS[identity.plan],
    used,
    remaining: Math.max(0, PLAN_LIMITS[identity.plan] - used),
    globalCap: GLOBAL_DAILY_CAP,
    globalUsed,
    resets: resetsText(identity.plan),
  };
}
