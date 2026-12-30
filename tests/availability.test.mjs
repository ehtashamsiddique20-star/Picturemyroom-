// Catalogue availability tests. No network, no spend.
// Run: node --experimental-strip-types tests/availability.test.mjs
//
// Price refresh 2026-12-27 confirmed 24 products dead, discontinued or
// out of stock: 20 Lowe's Canada, 2 Wayfair dead, 2 Wayfair out of
// stock. Daily audit 2026-12-28 confirmed the large King Boulevard
// armchair page is gone with no large variant left in the King Living
// Canada product sitemap, making 25 unavailable. They must never be
// planned or recommended. One unverified product, the Kavuus Finley
// sofa, stays available with its old checked date. Daily audit
// 2026-12-29 verified the Walmart boucle armchair live at the
// catalogue price, so its checked date moved to 2026-12-29.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { isAvailable, rankMatches } from "../app/shop-logic.ts";
import { choosePlanPicks, roomPieces } from "../app/style-definitions.ts";

const root = new URL("../", import.meta.url);
const read = (path) => readFileSync(new URL(path, root), "utf8");
const products = JSON.parse(read("data/products.json"));

const UNAVAILABLE_IDS = new Set([
  "2250758178375415", "4957419604344567", "1916955675077666",
  "1647139505411069", "1181166088673743", "1132953943495270",
  "1095854473871612", "1095700600553691", "1090141044443247",
  "2098076913625267", "4475337299210686", "2212824055503190",
  "2207141662655445", "2191452674243717", "2179887612119355",
  "2284541118302287", "2238612056177597", "2120943208022232",
  "1699017246868544", "4520545134678015", "28833405836259143",
  "29267013396317002", "29851119441146487", "40140142905634291",
  "24088672924093739",
]);
const UNVERIFIED_AVAILABLE_IDS = [
  "2001306309971458",
];

assert.equal(products.length, 67);
for (const product of products) {
  assert.equal(
    product.available,
    !UNAVAILABLE_IDS.has(product.id),
    `${product.id} ${product.name} availability flag is wrong`
  );
}
assert.equal(products.filter((p) => p.available === false).length, 25);
assert.equal(products.filter(isAvailable).length, 42);
for (const id of UNVERIFIED_AVAILABLE_IDS) {
  const product = products.find((p) => p.id === id);
  assert.ok(product, `unverified product ${id} missing`);
  assert.equal(product.available, true, `unverified product ${id} must stay available`);
  assert.equal(product.checked, "2026-12-03", `unverified product ${id} date changed`);
}

// Every piece category still has at least one available product. Rug
// Rug and Wall art were expanded on 2026-12-30 with verified Canada products.
const availableByPiece = new Map();
for (const product of products.filter(isAvailable)) {
  availableByPiece.set(product.piece, (availableByPiece.get(product.piece) || 0) + 1);
}
for (const piece of [
  "Sofa", "Armchair", "Coffee table", "Side table",
  "Rug", "Floor lamp", "Wall art", "Curtains",
]) {
  assert.ok(availableByPiece.get(piece) >= 1, `${piece} has no available product`);
}
assert.equal(availableByPiece.get("Rug"), 7);
assert.equal(availableByPiece.get("Wall art"), 6);

// Planner never plans unavailable products, budget ceiling holds, and
// every room type still plans real pieces at each tested budget.
const STYLES = [
  "Warm Minimalist", "South Asian", "Modern", "Scandinavian", "Boho",
  "Farmhouse", "Mid Century Modern", "Coastal", "Industrial",
  "Modern Minimalist", "Contemporary", "Luxury", "Traditional",
  "Budget-friendly",
];
const ROOMS = ["Living room", "Bedroom", "Kids' room", "Dining room", "Home office", "Kitchen", "Other room"];
for (const room of ROOMS) {
  for (const budget of [500, 1000, 2000, 5000, null]) {
    for (const style of STYLES) {
      const picks = choosePlanPicks(products, style, budget, room);
      const total = [...picks.values()].reduce((sum, p) => sum + p.price, 0);
      if (budget !== null) {
        assert.ok(total <= budget, `${style} ${room} ${budget} plan passes budget`);
      }
      assert.ok(picks.size >= 1, `${style} ${room} ${budget} planned nothing`);
      for (const [piece, pick] of picks) {
        assert.ok(roomPieces(room).includes(piece), `${room} planned wrong piece ${piece}`);
        assert.equal(pick.piece, piece);
        assert.ok(isAvailable(pick), `${style} ${room} planned unavailable ${pick.id}`);
        assert.ok(!UNAVAILABLE_IDS.has(pick.id));
      }
    }
  }
}

// Match never recommends unavailable products. Available exact pick
// stays first. Unavailable pick is not shown and is never labelled exact.
for (const product of products) {
  const result = rankMatches(products, {
    piece: product.piece,
    pickId: product.id,
    style: "Modern",
  });
  assert.ok(result.products.length >= 1, `${product.piece} match returned nothing`);
  for (const match of result.products) {
    assert.ok(isAvailable(match), `match recommended unavailable ${match.id}`);
    assert.ok(!UNAVAILABLE_IDS.has(match.id));
  }
  if (isAvailable(product)) {
    assert.equal(result.products[0].id, product.id, "available exact pick must be first");
    assert.equal(result.products[0].matchLabel, "The one in your design");
  } else {
    assert.ok(!result.products.some((p) => p.id === product.id));
    assert.ok(!result.products.some((p) => p.matchLabel === "The one in your design"));
  }
}

// Render route drops unavailable picks on the server, and homepage no
// longer presents Lowe's Canada as a live retailer.
assert.ok(read("app/api/render/route.ts").includes("p.available !== false"));
assert.ok(!read("app/page.tsx").includes("Lowe&rsquo;s"));

console.log("Availability tests passed: 25 unavailable excluded, 42 available, budgets and room types covered.");
