// Style difference tests. No network, no fal.ai, no spend.
// Run: node --experimental-strip-types tests/styles.test.mjs
//
// Tash reported 2026-12-27 that Modern, Warm Minimalist, South Asian and
// the other styles produced almost the same design. These tests prove the
// two safeguards: every style prompt carries a materially different
// identity, and catalogue planning picks different real products per
// style within the hard budget ceiling.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  STYLE_DEFINITIONS,
  choosePlanPicks,
  scoreProductForStyle,
  stylePrompt,
} from "../app/style-definitions.ts";

const products = JSON.parse(
  readFileSync(new URL("../data/products.json", import.meta.url), "utf8")
);
const CORE = ["Modern", "Warm Minimalist", "South Asian", "Scandinavian", "Boho"];

// Every style offered in Studio has a full identity.
for (const style of [
  ...CORE,
  "Farmhouse", "Mid Century Modern", "Coastal", "Industrial",
  "Modern Minimalist", "Contemporary", "Luxury", "Traditional",
  "Budget-friendly",
]) {
  const d = STYLE_DEFINITIONS[style];
  assert.ok(d, `missing style definition for ${style}`);
  for (const field of ["palette", "materials", "shapes", "textiles", "lighting", "decor", "avoid"]) {
    assert.ok(d[field].length > 20, `${style} ${field} is too thin`);
  }
  const prompt = stylePrompt(style);
  assert.ok(prompt.includes(`unmistakably ${style}`), `${style} prompt lacks identity`);
  assert.ok(prompt.includes("Do not use"), `${style} prompt lacks avoid traits`);
  assert.ok(prompt.includes("Only the architecture"), `${style} prompt must preserve the room`);
  assert.ok(!prompt.includes(" — ") && !prompt.includes(" - "), `${style} prompt has a dash connector`);
}

// Core style prompts are materially different from each other, not the
// same text with the name swapped.
{
  const prompts = CORE.map((s) => stylePrompt(s));
  const words = prompts.map(
    (p) => new Set(p.toLowerCase().replace(/[^a-z ]/g, "").split(/\s+/).filter((w) => w.length > 3))
  );
  for (let i = 0; i < CORE.length; i++) {
    for (let j = i + 1; j < CORE.length; j++) {
      const shared = [...words[i]].filter((w) => words[j].has(w)).length;
      const union = new Set([...words[i], ...words[j]]).size;
      const similarity = shared / union;
      assert.ok(
        similarity < 0.45,
        `${CORE[i]} and ${CORE[j]} prompts are too similar (${similarity.toFixed(2)})`
      );
    }
  }
  // Signature traits land in the right style only.
  assert.ok(stylePrompt("South Asian").includes("paisley"));
  assert.ok(stylePrompt("South Asian").includes("brass"));
  assert.ok(!stylePrompt("Scandinavian").includes("paisley"));
  assert.ok(stylePrompt("Boho").includes("rattan"));
  assert.ok(stylePrompt("Modern").includes("glass"));
  assert.ok(stylePrompt("Warm Minimalist").includes("clay"));
}

// Catalogue planning picks different real products per style and never
// passes the budget ceiling.
for (const budget of [500, 1000, 2000, 5000]) {
  const plans = new Map();
  for (const style of CORE) {
    const picks = choosePlanPicks(products, style, budget);
    const total = [...picks.values()].reduce((sum, p) => sum + p.price, 0);
    assert.ok(total <= budget, `${style} plan ${total} passes budget ${budget}`);
    assert.ok(picks.size >= 2, `${style} plan at ${budget} covers too few pieces`);
    for (const pick of picks.values()) {
      assert.ok(products.some((p) => p.id === pick.id), "planned product must be real");
    }
    plans.set(style, [...picks.values()].map((p) => p.id).sort().join(","));
  }
  if (budget >= 2000) {
    const unique = new Set(plans.values());
    assert.equal(unique.size, CORE.length, `plans at ${budget} must all differ`);
  }
}

// Signature product choices: South Asian reaches for colour, Scandinavian
// stays pale, Modern goes sleek, at a budget with real choice.
{
  const sofaColour = (style) => choosePlanPicks(products, style, 5000).get("Sofa")?.colour;
  assert.equal(sofaColour("South Asian"), "green");
  assert.equal(sofaColour("Scandinavian"), "grey");
  assert.notEqual(sofaColour("South Asian"), sofaColour("Scandinavian"));
  const lampColour = (style) => choosePlanPicks(products, style, 5000).get("Floor lamp")?.colour;
  assert.equal(lampColour("Warm Minimalist"), "cream");
  assert.equal(lampColour("Modern"), "black"); // gold lamp was a dead Lowe's listing, now unavailable
  // A green sofa scores for South Asian and against Scandinavian.
  const greenSofa = products.find((p) => p.piece === "Sofa" && p.colour === "green");
  assert.ok(scoreProductForStyle(greenSofa, "South Asian") > scoreProductForStyle(greenSofa, "Scandinavian"));
}

// No budget still plans a full set of real pieces per style.
for (const style of CORE) {
  const picks = choosePlanPicks(products, style, null);
  assert.equal(picks.size, 8, `${style} full plan should cover eight pieces`);
}

console.log("Style tests passed: distinct identities, distinct real product plans, budget ceiling held.");
