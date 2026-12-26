// Pure budget guardrail rules. Kept free of imports so the test script can
// run these exact rules with mocked counts and no paid API calls.

export const GLOBAL_DAILY_CAP = 30;
export const PLAN_LIMITS = {
  trial: 5,
  free: 2,
  gold: 100,
  premium: 300,
} as const;

export type GuardrailPlan = keyof typeof PLAN_LIMITS;

export type ReserveDecision =
  | { allowed: true; remainingAfter: number; globalRemainingAfter: number }
  | { allowed: false; reason: "global_cap" | "plan_limit"; remainingAfter: 0; globalRemainingAfter: number };

export function decideReserve(input: {
  plan: GuardrailPlan;
  identityUsed: number;
  globalUsed: number;
  globalCap?: number;
}): ReserveDecision {
  const cap = input.globalCap ?? GLOBAL_DAILY_CAP;
  const globalRemainingAfter = Math.max(0, cap - input.globalUsed - 1);
  if (input.globalUsed >= cap) {
    return { allowed: false, reason: "global_cap", remainingAfter: 0, globalRemainingAfter: 0 };
  }
  const limit = PLAN_LIMITS[input.plan];
  if (input.identityUsed >= limit) {
    return { allowed: false, reason: "plan_limit", remainingAfter: 0, globalRemainingAfter };
  }
  return {
    allowed: true,
    remainingAfter: limit - input.identityUsed - 1,
    globalRemainingAfter,
  };
}

// Period keys use Halifax local time, where Tash and the business are.
// Trial is a lifetime allowance. Free resets each ISO week. Paid plans
// reset each calendar month, including yearly billing.
export function periodKey(plan: GuardrailPlan, now = new Date()): string {
  if (plan === "trial") return "trial";
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Halifax",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value || 0);
  const year = get("year");
  const month = get("month");
  const day = get("day");
  if (plan === "gold" || plan === "premium") {
    return `${year}-${String(month).padStart(2, "0")}`;
  }
  const date = new Date(Date.UTC(year, month - 1, day));
  const weekday = date.getUTCDay() || 7;
  date.setUTCDate(date.getUTCDate() + 4 - weekday);
  const isoYear = date.getUTCFullYear();
  const yearStart = new Date(Date.UTC(isoYear, 0, 1));
  const week = Math.ceil(((date.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${isoYear}-W${String(week).padStart(2, "0")}`;
}

export function dayKey(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Halifax",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

export function planFromAmountCents(amount: number): "gold" | "premium" | null {
  if (amount === 2500 || amount === 24900) return "gold";
  if (amount === 4500 || amount === 44900) return "premium";
  return null;
}

export function isPaidPlanActive(status: string | null | undefined): boolean {
  return status === "active" || status === "trialing";
}
