// Core design state regression tests. No network, no design spend.
// Tash, 2026-12-31: changing style or options confused the system,
// numbers did not match and links did not show the exact item.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  canonicalPicks,
  exactFirstIsHonest,
  forcedContextKey,
  reconcileHotspots,
  settingsFingerprint,
} from "../app/design-state.ts";
import { rankMatches } from "../app/shop-logic.ts";

const pick = (piece, productId) => ({
  piece,
  productId,
  name: `${piece} product`,
  look: `${piece} look`,
});

// Bedroom plan order differs from fixed piece order. Numbers must
// follow fixed order in both picture and list.
const bedroom = canonicalPicks([
  pick("Side table", "side1"),
  pick("Rug", "rug1"),
  pick("Floor lamp", "lamp1"),
  pick("Wall art", "art1"),
  pick("Curtains", "curtain1"),
  pick("Armchair", "chair1"),
]);
assert.deepEqual(
  bedroom.map((p) => [p.n, p.piece, p.productId]),
  [
    [1, "Armchair", "chair1"],
    [2, "Side table", "side1"],
    [3, "Rug", "rug1"],
    [4, "Floor lamp", "lamp1"],
    [5, "Wall art", "art1"],
    [6, "Curtains", "curtain1"],
  ]
);

// Forced replacement appended last still gets its fixed order number.
const forced = canonicalPicks([
  pick("Sofa", "sofa1"),
  pick("Rug", "rug1"),
  pick("Armchair", "chairNew"),
]);
assert.deepEqual(forced.map((p) => [p.n, p.piece]), [[1, "Sofa"], [2, "Armchair"], [3, "Rug"]]);

// Stale hotspots from a previous design or replaced product are
// dropped. Missing product id is bound to the planned product.
// Numbers are renumbered from canonical picks, never trusted.
const spots = reconcileHotspots(
  [
    { n: 9, piece: "Rug", productId: "rug1", x: 50, y: 80 },
    { n: 8, piece: "Armchair", productId: "chairOld", x: 20, y: 50 },
    { n: 7, piece: "Sofa", x: 50, y: 50 },
    { n: 6, piece: "Coffee table", productId: "tableOld", x: 50, y: 65 },
  ],
  forced
);
assert.deepEqual(
  spots.map((s) => [s.n, s.piece, s.productId]),
  [[1, "Sofa", "sofa1"], [3, "Rug", "rug1"]]
);

// Tap number and list item resolve through the same pick id, and the
// exact planned product is first with similar alternatives labelled.
const catalogue = [
  { id: "sofa1", piece: "Sofa", styles: ["Modern"], name: "Exact sofa", brand: "A", price: 900, currency: "CAD", retailer: "Store A", image: "", url: "https://example.com/sofa1", colour: "grey", look: "grey sofa", available: true },
  { id: "sofa2", piece: "Sofa", styles: ["Modern"], name: "Similar sofa", brand: "B", price: 850, currency: "CAD", retailer: "Store B", image: "", url: "https://example.com/sofa2", colour: "grey", look: "grey sofa", available: true },
  { id: "chair1", piece: "Armchair", styles: ["Modern"], name: "Chair", brand: "A", price: 300, currency: "CAD", retailer: "Store A", image: "", url: "https://example.com/chair1", colour: "cream", look: "cream chair", available: true },
];
const match = rankMatches(catalogue, { piece: "Sofa", style: "Modern", pickId: "sofa1" });
assert.equal(match.products[0].id, "sofa1");
assert.equal(match.products[0].matchLabel, "The one in your design");
assert.equal(match.products[1].matchLabel, "Similar alternative");
assert.ok(exactFirstIsHonest(match.products, "sofa1"));
assert.ok(!exactFirstIsHonest([...match.products].reverse(), "sofa1"));

// Unavailable planned product is never claimed exact.
const unavailable = rankMatches(
  catalogue.map((p) => (p.id === "sofa1" ? { ...p, available: false } : p)),
  { piece: "Sofa", style: "Modern", pickId: "sofa1" }
);
assert.notEqual(unavailable.products[0].id, "sofa1");
assert.notEqual(unavailable.products[0].matchLabel, "The one in your design");

// Any option change changes the fingerprint. Forced context changes
// with style, budget, room, country and photo.
const base = {
  photoKey: "100:abc",
  style: "Modern",
  budget: 2000,
  country: "CA",
  roomType: "Living room",
  keep: "",
  remove: "",
  notes: "",
  colours: "",
  dimensions: "12x10x8",
  smallRoom: false,
};
for (const change of [
  { style: "Coastal" },
  { budget: 5000 },
  { roomType: "Bedroom" },
  { country: "US" },
  { keep: "my sofa" },
  { remove: "old TV" },
  { notes: "reading corner" },
  { colours: "sage" },
  { dimensions: "14x10x8" },
  { smallRoom: true },
  { photoKey: "101:def" },
]) {
  assert.notEqual(settingsFingerprint({ ...base, ...change }), settingsFingerprint(base));
}
for (const change of [
  { style: "Coastal" },
  { budget: 5000 },
  { roomType: "Bedroom" },
  { country: "US" },
  { photoKey: "101:def" },
]) {
  assert.notEqual(forcedContextKey({ ...base, ...change }), forcedContextKey(base));
}

// Source guards: race tokens, option invalidation, accepted picks and
// Android parity stay wired. These are the exact stale state paths
// that produced mismatched numbers and wrong exact claims.
const web = readFileSync(new URL("../app/studio/page.tsx", import.meta.url), "utf8");
for (const needle of [
  "optionChanged(true)",
  "runToken",
  "markToken",
  "matchToken",
  "data.acceptedPicks",
  "reconcileHotspots",
  "designStale",
  "carryForced",
]) {
  assert.ok(web.includes(needle), `website missing ${needle}`);
}
const render = readFileSync(new URL("../app/api/render/route.ts", import.meta.url), "utf8");
assert.ok(render.includes("acceptedPicks: canonicalPicks"));
const android = readFileSync(
  new URL("../../../android-app/src/App.tsx", import.meta.url),
  "utf8"
);
for (const needle of [
  "optionChanged()",
  "runToken",
  "markToken",
  "matchToken",
  "result.acceptedPicks",
  "reconcileHotspots",
  "roomType,",
  "setDesignStyle(project.designStyle || project.style)",
  "settingsFingerprint() !== resultFingerprint",
]) {
  assert.ok(android.includes(needle), `android missing ${needle}`);
}

console.log("design-state tests passed");
