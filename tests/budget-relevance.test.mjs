// Budget pivot and cheap relevance check. No network, no paid calls.
// Tash rejected US$0.45 a design on 2026-12-31. Standard Seedream
// stays, expensive engines are off by default, free allowances shrink.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { GLOBAL_DAILY_CAP, PLAN_LIMITS } from "../app/guardrails-core.ts";
import { resolveRenderEngine } from "../app/render-multi.ts";
import {
  colourFamilyOfHex,
  strongColourMismatch,
  strongShapeMismatch,
  verifiedClaim,
} from "../app/relevance-check.ts";

assert.equal(GLOBAL_DAILY_CAP, 20);
assert.equal(PLAN_LIMITS.trial, 2);
assert.equal(PLAN_LIMITS.free, 1);
assert.equal(PLAN_LIMITS.gold, 100);
assert.equal(PLAN_LIMITS.premium, 200);

// Expensive engines need owner AND explicit env opt in.
assert.equal(resolveRenderEngine("bria-exact", true), "seedream");
assert.equal(resolveRenderEngine("nano-banana-pro", true), "seedream");
assert.equal(resolveRenderEngine("bria-exact", true, true), "bria-exact");
assert.equal(resolveRenderEngine("nano-banana-pro", false, true), "seedream");
assert.equal(resolveRenderEngine(undefined, true, true), "seedream");

const route = readFileSync(new URL("../app/api/render/route.ts", import.meta.url), "utf8");
assert.ok(route.includes('process.env.ALLOW_EXPENSIVE_EXACT_TEST !== "1"'));
assert.ok(route.includes("expensive design test is turned off"));
assert.ok(
  route.indexOf("ALLOW_EXPENSIVE_EXACT_TEST") < route.indexOf("reserveDesign(req"),
  "expensive engine rejected before reservation and paid call"
);

const studio = readFileSync(new URL("../app/studio/page.tsx", import.meta.url), "utf8");
assert.ok(!studio.includes("Exact Pro test"));
assert.ok(!studio.includes("Bria Exact test"));
assert.ok(studio.includes("verifiedClaim(pick, pictured, spot)"));
assert.ok(studio.includes("Your first 2 designs are free"));
assert.ok(studio.includes("Then 1 design a week"));
assert.ok(studio.includes("never promise a pictured piece is 100 percent identical"));

// Colour families.
assert.equal(colourFamilyOfHex("#808080"), "grey");
assert.equal(colourFamilyOfHex("#1d4ed8"), "blue");
assert.equal(colourFamilyOfHex("#15803d"), "green");
assert.equal(colourFamilyOfHex("nope"), "unknown");

// Strong mismatch downgrades. Grey product pictured saturated blue.
const greyChair = { piece: "Armchair", colour: "grey", look: "grey fabric armchair", claim: "exact" };
assert.equal(strongColourMismatch(greyChair, "#1d4ed8"), true);
assert.equal(verifiedClaim(greyChair, "#1d4ed8", { bw: 20, bh: 30 }), "closest");
// Compatible or ambiguous evidence keeps exact.
assert.equal(verifiedClaim(greyChair, "#8a8d90", { bw: 20, bh: 30 }), "exact");
assert.equal(verifiedClaim(greyChair, null, { bw: 20, bh: 30 }), "exact");
const beigeRug = { piece: "Rug", colour: "beige", look: "beige woven rug", claim: "exact" };
assert.equal(verifiedClaim(beigeRug, "#c9b18c", { bw: 60, bh: 25 }), "exact");
// Closest never upgrades.
assert.equal(verifiedClaim({ ...greyChair, claim: "closest" }, "#8a8d90"), "closest");

// Shape: round table pictured as a long rectangle downgrades.
const roundTable = { piece: "Coffee table", colour: "oak", look: "round oak coffee table", claim: "exact" };
assert.equal(strongShapeMismatch(roundTable, { bw: 60, bh: 15 }), true);
assert.equal(verifiedClaim(roundTable, "#a9743f", { bw: 60, bh: 15 }), "closest");
assert.equal(verifiedClaim(roundTable, "#a9743f", { bw: 30, bh: 25 }), "exact");

console.log("budget-relevance tests passed: cap 20, trial 2, free 1 a week, expensive engines off, cheap colour and shape downgrade.");
