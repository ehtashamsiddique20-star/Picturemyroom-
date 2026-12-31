// Exact identity regression tests. No network, no paid renders.
// Tash Coastal screenshots, 2026-12-31: wicker striped seating and a
// rectangular wood coffee table were pictured, while Number 1 opened a
// grey modern armchair and Number 2 opened a round slatted table, both
// labelled exact.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  assessStyleCompatibility,
  choosePlanPicks,
  stylePrompt,
} from "../app/style-definitions.ts";
import {
  exactProductLockPrompt,
  rankMatches,
  renderGuidance,
  selectHotspots,
} from "../app/shop-logic.ts";
import { referencePrompt, selectProductReferences } from "../app/render-multi.ts";
import { exactFirstIsHonest, reconcileHotspots } from "../app/design-state.ts";

const products = JSON.parse(readFileSync(new URL("../data/products.json", import.meta.url), "utf8"));
const available = products.filter((p) => p.available !== false);
const costway = available.find((p) => p.name.includes("COSTWAY Modern Accent Armchair"));
const layla = available.find((p) => p.name.includes("Layla Scandinavian Modern Coffee Table"));
assert.ok(costway && layla, "screenshot products exist in catalogue");
assert.equal(assessStyleCompatibility(costway, "Coastal").claim, "closest");
assert.equal(assessStyleCompatibility(layla, "Coastal").claim, "closest");

// Coastal catalogue coverage is thin and has no Coastal tagged product.
// Planner may include closest pieces for coverage, but never exact ones
// without compatibility evidence.
assert.equal(available.filter((p) => p.styles.includes("Coastal")).length, 0);
for (const budget of [500, 1000, 2000, 5000, null]) {
  const picks = choosePlanPicks(products, "Coastal", budget);
  for (const pick of picks.values()) {
    const assessment = assessStyleCompatibility(pick, "Coastal");
    assert.equal(pick.claim, assessment.claim, `${pick.piece} claim must match compatibility`);
    if (pick.claim === "exact") assert.ok(assessment.compatible);
  }
  if (budget) {
    const total = [...picks.values()].reduce((sum, p) => sum + p.price, 0);
    assert.ok(total <= budget, `Coastal plan ${total} exceeds ${budget}`);
  }
}

// Style governs surfaces and non shoppable styling only.
const coastal = stylePrompt("Coastal");
assert.ok(coastal.includes("Style governs only surfaces"));
assert.ok(coastal.includes("Exact products outrank style"));
assert.ok(coastal.includes("Exact products outrank style"));
assert.ok(!coastal.includes("Change the sofa colour and shape"));

// Exact lock first and last in reference prompt, duplicates banned.
const refs = selectProductReferences([
  { piece: "Sofa", productId: "111", name: "Sofa", look: "grey linen sofa", colour: "grey", claim: "exact" },
  { piece: "Armchair", productId: costway.id, name: costway.name, look: costway.look, colour: costway.colour, claim: "closest" },
]);
assert.deepEqual(refs.map((r) => r.pick.piece), ["Sofa"], "closest product gets no exact reference");
const prompt = referencePrompt(refs);
assert.ok(prompt.startsWith("Exact product lock first"));
assert.ok(prompt.includes("No duplicate seating"));
assert.ok(prompt.includes("no matching extra armchairs"));
assert.ok(prompt.trimEnd().endsWith("it must appear exactly once."));
assert.ok(exactProductLockPrompt([{ piece: "Armchair", claim: "closest" }]).includes("not be presented as exact"));

// Closest guidance does not force pictured identity.
const closestGuidance = renderGuidance({ piece: "Coffee table", name: layla.name, look: layla.look, claim: "closest" });
assert.ok(closestGuidance.includes("only the closest catalogue match"));
assert.ok(!closestGuidance.includes("must be this exact real product"));

// Match labels stay honest.
const closestMatch = rankMatches(products, { piece: "Armchair", style: "Coastal", pickId: costway.id, claim: "closest" });
assert.equal(closestMatch.products[0].id, costway.id);
assert.equal(closestMatch.products[0].matchLabel, "Closest real match");
assert.ok(exactFirstIsHonest(closestMatch.products, costway.id, "closest"));
assert.ok(!exactFirstIsHonest(closestMatch.products, costway.id, "exact"));

// Hotspots stay fully inside with phone margin and rug point sits inside
// the rug box, not on the near floor edge.
const spots = selectHotspots([
  { piece: "Wall art", productId: "a", bx: 40, by: -20, bw: 30, bh: 25, score: 3 },
  { piece: "Rug", productId: "r", bx: 15, by: 62, bw: 70, bh: 34, score: 3 },
  { piece: "Armchair", productId: "c", bx: 88, by: 45, bw: 20, bh: 35, score: 3 },
], ["Armchair", "Rug", "Wall art"]);
for (const spot of spots) {
  assert.ok(spot.x >= 8 && spot.x <= 92, `x margin ${spot.x}`);
  assert.ok(spot.y >= 8 && spot.y <= 92, `y margin ${spot.y}`);
}
const rug = spots.find((s) => s.piece === "Rug");
assert.ok(rug.y < 62 + 34 * 0.5, "rug dot above geometric centre");
const reconciled = reconcileHotspots(
  [{ n: 9, piece: "Wall art", productId: "a", x: 50, y: 1 }],
  [{ piece: "Wall art", productId: "a", name: "Art", look: "art", claim: "exact" }]
);
assert.equal(reconciled[0].y, 8, "saved or stale hotspot clamped inside");

// Render route wiring: server claim, exact lock, fallback downgrade.
const route = readFileSync(new URL("../app/api/render/route.ts", import.meta.url), "utf8");
assert.ok(route.includes("assessStyleCompatibility(product, styleName)"));
assert.ok(route.includes("Client claim is ignored"));
assert.ok(route.includes('outcome.mode === "seedream"'));
assert.ok(route.includes("Flux multi and single fallback"));
assert.ok(route.split("exactProductLockPrompt(validPicks)").length >= 4, "lock first and last");
const studio = readFileSync(new URL("../app/studio/page.tsx", import.meta.url), "utf8");
assert.ok(studio.includes("Closest real match, not exact"));
assert.ok(!studio.includes("Replace the movable furniture and decor with ${effectiveStyle} pieces"));

console.log("exact identity tests passed");
