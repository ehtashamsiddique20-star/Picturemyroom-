// Studio clarity, numbering and transformation tests. No network, no spend.
// Run: node --experimental-strip-types tests/studio-clarity.test.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  detectionPhrases,
  rankMatches,
  renderGuidance,
  selectHotspots,
} from "../app/shop-logic.ts";
import {
  budgetPrompt,
  choosePlanPicks,
  roomPieces,
  roomPrompt,
  surfacePrompt,
  transformationPrompt,
} from "../app/style-definitions.ts";

const root = new URL("../", import.meta.url);
const read = (path) => readFileSync(new URL(path, root), "utf8");
const products = JSON.parse(read("data/products.json"));

// Copy: free account is per week everywhere, never per day.
for (const path of [
  "app/studio/page.tsx",
  "app/layout.tsx",
  "app/page.tsx",
  "app/Plans.tsx",
  "app/login/page.tsx",
  "app/guardrails.ts",
]) {
  const text = read(path);
  assert.ok(!/2 designs (per|a) day/i.test(text), `${path} says 2 designs per day`);
  assert.ok(!/two designs (per|a) day/i.test(text), `${path} says two designs per day`);
}
const studio = read("app/studio/page.tsx");
for (const phrase of [
  "1</span> Add your room photo",
  "2</span> Choose style and budget",
  "3</span> Create your design",
  "Take a photo",
  "Upload a photo",
  "Whole room. Good light. JPG or PNG.",
  "Your photo is used to make your design.",
  "Add a photo first to start.",
  "Anything you want to KEEP, exactly as it is?",
  "Shop {shoppingPieces.length} pieces, numbers 1 to {shoppingPieces.length}",
  "Not marked on the picture. Tap to shop.",
  "The one in your design",
  "Closest real matches are labelled Closest real match",
  "never promise a pictured piece is 100 percent identical",
  "Your first 2 designs are free",
  "Then 1 design a week",
]) {
  assert.ok(studio.includes(phrase), `Studio missing: ${phrase}`);
}
assert.ok(studio.indexOf("Take a photo") < studio.indexOf("2</span> Choose style and budget"));
assert.ok(read("app/MobileCta.tsx").includes('pathname === "/studio"'));
assert.ok(!studio.includes("Quick design for free"));

// Numbering: planned list numbers stay fixed even when only some pieces
// are located. Four planned pieces, two dots, dots keep numbers 2 and 4.
{
  const planned = ["Sofa", "Armchair", "Rug", "Floor lamp"];
  const hotspots = selectHotspots(
    [
      { piece: "Floor lamp", productId: "lamp1", bx: 82, by: 20, bw: 8, bh: 55, score: 4 },
      { piece: "Armchair", productId: "chair1", bx: 65, by: 45, bw: 18, bh: 30, score: 4 },
    ],
    planned
  );
  assert.deepEqual(hotspots.map((h) => h.n), [2, 4]);
  assert.deepEqual(hotspots.map((h) => h.piece), ["Armchair", "Floor lamp"]);
  assert.equal(planned.length, 4);
}

// Numbering regression, 2026-12-27 audit: bedroom and dining plans list
// pieces in a different order than the shopping list. Dots must still
// carry the shopping list number for their piece.
{
  const planned = roomPieces("Bedroom");
  const list = ["Sofa", "Armchair", "Coffee table", "Side table", "Rug", "Floor lamp", "Wall art", "Curtains"].filter((pc) => planned.includes(pc));
  const boxes = {
    Armchair: [65, 45, 18, 30], "Side table": [80, 55, 10, 18], Rug: [10, 75, 70, 20],
    "Floor lamp": [88, 20, 7, 55], "Wall art": [35, 10, 25, 25], Curtains: [2, 5, 15, 70],
  };
  const hotspots = selectHotspots(
    planned.map((piece) => ({ piece, productId: `id-${piece}`, bx: boxes[piece][0], by: boxes[piece][1], bw: boxes[piece][2], bh: boxes[piece][3], score: 4 })),
    planned
  );
  for (const h of hotspots) assert.equal(list[h.n - 1], h.piece, `dot ${h.n} is ${h.piece}, list says ${list[h.n - 1]}`);
  assert.deepEqual(hotspots.map((h) => h.n), list.map((_, i) => i + 1));
}

// Product photos come from our own site, not expiring signed CDN links.
{
  const matchRoute = read("app/api/match/route.ts");
  assert.ok(matchRoute.includes("https://picturemyroom.com/products/${p.id}.jpg"));
  assert.ok(!matchRoute.includes("image: p.image"));
  const renderRoute = read("app/api/render/route.ts");
  assert.ok(renderRoute.includes("catalogueById"), "render picks must be checked against the catalogue");
}

// Detection recall: several phrases per piece, specific first.
{
  const phrases = detectionPhrases({ piece: "Sofa", colour: "green", look: "green velvet curved sofa" });
  assert.ok(phrases.length >= 4);
  assert.ok(phrases[0].includes("green"));
  assert.ok(phrases.some((p) => p.includes("couch")));
  assert.equal(new Set(phrases).size, phrases.length);
}

// Exact product first, alternatives never implied exact.
{
  const sofa = products.find((p) => p.piece === "Sofa");
  const result = rankMatches(products, { piece: "Sofa", pickId: sofa.id, style: "Luxury" });
  assert.equal(result.products[0].id, sofa.id);
  assert.equal(result.products[0].matchLabel, "The one in your design");
  for (const alt of result.products.slice(1)) {
    assert.equal(alt.matchLabel, "Similar alternative");
  }
  const guidance = renderGuidance({ piece: sofa.piece, look: sofa.look, colour: sofa.colour });
  assert.ok(guidance.includes("exact real product and no substitute"));
  assert.ok(guidance.includes("Do not redesign it"));
}

// Surfaces, room type and budget tier transform the design.
{
  const luxury = transformationPrompt("Luxury", "Bedroom", 4000, "CAD");
  assert.ok(luxury.includes("panel moulding"));
  assert.ok(luxury.includes("velvet curtains"));
  assert.ok(luxury.includes("chandelier"));
  assert.ok(luxury.includes("beautifully made bed"));
  assert.ok(luxury.includes("Do not put a living room sofa set"));
  assert.ok(luxury.includes("generous budget"));
  assert.ok(surfacePrompt("South Asian").includes("emerald or burgundy feature wall"));
  assert.ok(surfacePrompt("South Asian").includes("patterned rug"));
  assert.ok(roomPrompt("Bedroom", "South Asian").includes("headboard"));
  assert.ok(budgetPrompt(2000, "CAD").includes("comfortable budget"));
  assert.ok(budgetPrompt(500, "CAD").includes("tight budget"));
  assert.ok(!luxury.includes(" — ") && !luxury.includes(" - "));
}

// Bedroom planning never plans a living room sofa set.
{
  assert.ok(!roomPieces("Bedroom").includes("Sofa"));
  assert.ok(!roomPieces("Bedroom").includes("Coffee table"));
  for (const budget of [2000, 4000]) {
    const picks = choosePlanPicks(products, "South Asian", budget, "Bedroom");
    assert.ok(!picks.has("Sofa"), `bedroom ${budget} planned a sofa`);
    assert.ok(!picks.has("Coffee table"), `bedroom ${budget} planned a coffee table`);
    const total = [...picks.values()].reduce((sum, p) => sum + p.price, 0);
    assert.ok(total <= budget, `bedroom ${budget} plan passes budget`);
    assert.ok(picks.size >= 3, `bedroom ${budget} plan covers too few pieces`);
  }
  const luxuryBedroom = choosePlanPicks(products, "Luxury", 4000, "Bedroom");
  assert.ok(luxuryBedroom.size >= 4);
}

console.log("Studio clarity tests passed: copy, numbering, detection phrases, exact first, surfaces, bedroom and budget tiers.");
