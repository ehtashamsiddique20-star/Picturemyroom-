// Paid plan economics and copy consistency. No network, no spend.
// Tash chose the US$0.04 standard design route on 2026-12-31 and
// asked for paid plans to stay safely inside that cost.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PLAN_LIMITS } from "../app/guardrails-core.ts";
import {
  PLAN_ECONOMICS,
  monthlyPlanEconomics,
  variableCostCadPerDesign,
} from "../app/plan-economics.ts";

const root = new URL("../", import.meta.url);
const read = (path) => readFileSync(new URL(path, root), "utf8");
const android = readFileSync(
  new URL("../../android-app/src/App.tsx", root),
  "utf8"
);

assert.equal(PLAN_LIMITS.trial, 2);
assert.equal(PLAN_LIMITS.free, 1);
assert.equal(PLAN_LIMITS.gold, 100);
assert.equal(PLAN_LIMITS.premium, 200);
assert.ok(Math.abs(variableCostCadPerDesign() - 0.084) < 1e-9);

for (const plan of ["gold", "premium"]) {
  for (const billing of ["monthly", "yearly"]) {
    const result = monthlyPlanEconomics({
      plan,
      billing,
      designsPerMonth: PLAN_LIMITS[plan],
    });
    assert.ok(
      result.variableCostShareOfNetRevenue <=
        PLAN_ECONOMICS.maxVariableCostShareOfNetRevenue,
      `${plan} ${billing} variable cost share ${result.variableCostShareOfNetRevenue} exceeds the safety ceiling`
    );
    assert.ok(
      result.contributionAfterVariableCostCad > 0,
      `${plan} ${billing} must stay positive after tax buffer, Stripe fee, render, and detection allowance`
    );
  }
}

// The old Premium allowance is the failure this guardrail exists to
// catch. At 300 designs, yearly Premium breaks the safety ceiling.
assert.ok(
  monthlyPlanEconomics({
    plan: "premium",
    billing: "yearly",
    designsPerMonth: 300,
  }).variableCostShareOfNetRevenue >
    PLAN_ECONOMICS.maxVariableCostShareOfNetRevenue
);

const webSources = [
  "app/Plans.tsx",
  "app/layout.tsx",
  "app/page.tsx",
  "app/terms/page.tsx",
  "app/styles/[slug]/page.tsx",
  "app/studio/page.tsx",
  "app/studio/SavedProjects.tsx",
].map((path) => [path, read(path)]);
const allSources = [...webSources, ["android-app/src/App.tsx", android]];
const combined = allSources.map(([, source]) => source).join("\n");

for (const phrase of [
  "2 free trial designs",
  "1 design a week",
  "100 designs a month",
  "200 designs a month",
]) {
  assert.ok(combined.includes(phrase), `plan copy missing: ${phrase}`);
}

for (const banned of [
  /300 designs a month/i,
  /5 free (trial )?designs/i,
  /first 5 designs/i,
  /2 designs a week/i,
  /priority queue/i,
  /replace one (item|piece)/i,
  /faster results/i,
  /pro features/i,
]) {
  assert.ok(!banned.test(combined), `plan copy must not include ${banned}`);
}

// User plans are capped. Owner testing is the only unlimited wording.
for (const [path, source] of allSources) {
  for (const line of source.split("\n")) {
    if (/unlimited/i.test(line)) {
      assert.ok(
        /owner/i.test(line),
        `${path} has unlimited wording outside owner testing: ${line.trim()}`
      );
    }
  }
}

// Expensive engines stay out of user facing plan and Studio copy.
const plans = read("app/Plans.tsx");
const studio = read("app/studio/page.tsx");
assert.ok(!/Bria|Nano Banana|Exact Pro/i.test(plans));
assert.ok(!studio.includes("Exact Pro test"));
assert.ok(!studio.includes("Bria Exact test"));
assert.ok(!android.includes("buy.stripe.com"), "Android must not steer to Stripe checkout");

// Saved projects and downloads stay honest until webhook gating:
// included with paid plans, open to signed in accounts right now, and
// stored on the device or phone without sync.
assert.ok(plans.includes("open to every signed in account right now"));
assert.ok(plans.includes("do not sync to other devices yet"));
assert.ok(android.includes("Saved rooms stay on this phone"));
assert.ok(android.includes("They do not sync to other devices yet"));
assert.ok(android.includes("open on this phone right now"));

console.log(
  "plan-economics tests passed: Gold 100 and Premium 200 stay under 55 percent of net revenue after tax buffer, Stripe fees, render, and detection allowance."
);
