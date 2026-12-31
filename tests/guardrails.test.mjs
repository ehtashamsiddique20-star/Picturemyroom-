// Mocked guardrail tests. No network, no Supabase, no fal.ai, no spend.
// Run: node --experimental-strip-types tests/guardrails.test.mjs
import assert from "node:assert/strict";
import {
  GLOBAL_DAILY_CAP,
  decideReserve,
  isPaidPlanActive,
  periodKey,
  planFromAmountCents,
} from "../app/guardrails-core.ts";

// Simulated reservation store with the same rules as the SQL function.
function makeStore() {
  const rows = [];
  return {
    reserve(plan, identity) {
      const globalUsed = rows.filter((r) => r.status !== "released").length;
      const identityUsed = rows.filter(
        (r) => r.identity === identity && r.status !== "released"
      ).length;
      const decision = decideReserve({ plan, identityUsed, globalUsed });
      if (!decision.allowed) return { ...decision, paidCallMade: false };
      const row = { id: rows.length + 1, identity, status: "reserved" };
      rows.push(row);
      return { ...decision, id: row.id, paidCallMade: true };
    },
    finish(id, status) {
      const row = rows.find((r) => r.id === id);
      if (row && row.status === "reserved") row.status = status;
    },
    used(identity) {
      return rows.filter((r) => r.identity === identity && r.status !== "released").length;
    },
  };
}

// Global cap blocks design 21 with no paid call.
{
  const store = makeStore();
  for (let i = 0; i < GLOBAL_DAILY_CAP; i++) {
    const r = store.reserve("premium", `user-${i}`);
    assert.equal(r.allowed, true);
    store.finish(r.id, "completed");
  }
  const blocked = store.reserve("premium", "user-next");
  assert.equal(blocked.allowed, false);
  assert.equal(blocked.reason, "global_cap");
  assert.equal(blocked.paidCallMade, false);
}

// Trial blocks design 3. Budget pivot 2026-12-31: 2 free.
{
  const store = makeStore();
  for (let i = 0; i < 2; i++) store.finish(store.reserve("trial", "visitor").id, "completed");
  const blocked = store.reserve("trial", "visitor");
  assert.equal(blocked.allowed, false);
  assert.equal(blocked.reason, "plan_limit");
  assert.equal(blocked.paidCallMade, false);
}

// Free account blocks design 2 in one week. Budget pivot: 1 a week.
{
  const store = makeStore();
  for (let i = 0; i < 1; i++) store.finish(store.reserve("free", "free-user").id, "completed");
  assert.equal(store.reserve("free", "free-user").allowed, false);
}

// Failed render releases the reserve, so the count is given back.
{
  const store = makeStore();
  const first = store.reserve("trial", "visitor");
  assert.equal(store.used("visitor"), 1);
  store.finish(first.id, "released");
  assert.equal(store.used("visitor"), 0);
  assert.equal(store.reserve("trial", "visitor").allowed, true);
}

// Paid allowance logic. Gold 100 and Premium 200, checked at the boundary
// without filling the global cap.
assert.equal(decideReserve({ plan: "gold", identityUsed: 99, globalUsed: 0 }).allowed, true);
assert.equal(decideReserve({ plan: "gold", identityUsed: 100, globalUsed: 0 }).allowed, false);
assert.equal(decideReserve({ plan: "premium", identityUsed: 199, globalUsed: 0 }).allowed, true);
assert.equal(decideReserve({ plan: "premium", identityUsed: 200, globalUsed: 0 }).allowed, false);

// Periods. Paid resets monthly including yearly billing. Free resets weekly.
assert.equal(periodKey("gold", new Date("2026-12-26T12:00:00Z")), "2026-12");
assert.equal(periodKey("premium", new Date("2027-01-01T12:00:00Z")), "2027-01");
assert.notEqual(
  periodKey("free", new Date("2026-12-21T12:00:00Z")),
  periodKey("free", new Date("2026-12-28T12:00:00Z"))
);
assert.equal(periodKey("trial", new Date("2027-06-01T12:00:00Z")), "trial");

// Stripe amount mapping and entitlement status.
assert.equal(planFromAmountCents(2500), "gold");
assert.equal(planFromAmountCents(24900), "gold");
assert.equal(planFromAmountCents(4500), "premium");
assert.equal(planFromAmountCents(44900), "premium");
assert.equal(planFromAmountCents(1000), null);
assert.equal(isPaidPlanActive("active"), true);
assert.equal(isPaidPlanActive("trialing"), true);
assert.equal(isPaidPlanActive("past_due"), false);
assert.equal(isPaidPlanActive("canceled"), false);

console.log("Guardrail tests passed: global cap, trial, free week, release on failure, paid limits, periods, Stripe mapping.");
