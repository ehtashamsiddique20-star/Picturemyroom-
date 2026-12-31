// Pure budget guardrail rules. Kept free of imports so the test script can
// run these exact rules with mocked counts and no paid API calls.

export const GLOBAL_DAILY_CAP = 20;
export const PLAN_LIMITS = {
  trial: 2,
  free: 1,
  gold: 100,
  premium: 300,
} as const;

export type GuardrailPlan = keyof typeof PLAN_LIMITS;

// Owner testing access. This file is only imported by server routes and
// tests, never by client components, so the default owner emails stay
// server side. OWNER_EMAILS in the server environment replaces these
// defaults when set. Access is decided only from an email that Supabase
// has verified for a signed in account. Anything the client sends, such
// as an email or plan field in a request body, is never passed here.
export const DEFAULT_OWNER_EMAILS = [
  "ehtashamsiddique20@gmail.com",
  "ehtashaam.siddique@gmail.com",
] as const;

export function parseOwnerEmails(
  configured?: string | readonly string[] | null
): string[] {
  const raw =
    configured == null
      ? [...DEFAULT_OWNER_EMAILS]
      : typeof configured === "string"
        ? configured.split(/[,\s;]+/)
        : [...configured];
  const emails = raw
    .map((value) => value.trim().toLowerCase())
    .filter((value) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(value));
  // An empty or invalid OWNER_EMAILS value falls back to the defaults
  // rather than locking the owner out or opening access to everyone.
  return emails.length ? Array.from(new Set(emails)) : [...DEFAULT_OWNER_EMAILS];
}

export function hasOwnerAccess(input: {
  // Email from the Supabase verified user record for the access token.
  verifiedEmail?: string | null;
  // True only when Supabase shows that email as confirmed.
  emailConfirmed?: boolean;
  configuredEmails?: string | readonly string[] | null;
}): boolean {
  if (!input.emailConfirmed || !input.verifiedEmail) return false;
  return parseOwnerEmails(input.configuredEmails).includes(
    input.verifiedEmail.trim().toLowerCase()
  );
}

export type ReserveDecision =
  | { allowed: true; remainingAfter: number; globalRemainingAfter: number }
  | { allowed: false; reason: "global_cap" | "plan_limit"; remainingAfter: 0; globalRemainingAfter: number };

export function decideReserve(input: {
  plan: GuardrailPlan;
  identityUsed: number;
  globalUsed: number;
  globalCap?: number;
  // True only for a verified owner account, decided server side by
  // hasOwnerAccess. Owner testing bypasses plan counters and the
  // global cap. Rate limits still apply in guardrails.ts.
  owner?: boolean;
}): ReserveDecision {
  if (input.owner) {
    return {
      allowed: true,
      remainingAfter: Number.POSITIVE_INFINITY,
      globalRemainingAfter: Math.max(
        0,
        (input.globalCap ?? GLOBAL_DAILY_CAP) - input.globalUsed
      ),
    };
  }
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
