// Saved projects, downloads and honest plan wording tests.
// No network, no spend.
// Run: node --experimental-strip-types tests/saved-projects.test.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  MAX_SAVED_PROJECTS,
  downloadFileName,
  parseSavedProjects,
  savedProjectsKey,
  shoppingListCsv,
  shoppingListText,
} from "../app/studio/saved-projects.ts";

const root = new URL("../", import.meta.url);
const read = (path) => readFileSync(new URL(path, root), "utf8");

// Storage is keyed to the signed in account, on this device.
assert.equal(savedProjectsKey("user-123"), "pmr.savedProjects.user-123");
assert.ok(MAX_SAVED_PROJECTS > 0);

// Parsing keeps good projects and drops broken or unsafe entries.
const good = {
  id: "a",
  createdAt: "2026-12-30T00:00:00.000Z",
  title: "Warm Minimalist living room",
  style: "Warm Minimalist",
  roomType: "Living room",
  budget: 1000,
  country: "CA",
  photo: "data:image/jpeg;base64,abc",
  result: "data:image/jpeg;base64,def",
  items: [
    {
      n: 2,
      piece: "Rug",
      productId: "rug-1",
      name: 'Wool rug, "natural"',
      retailer: "Example Store",
      price: 199.99,
      currency: "CAD",
      url: "https://example.com/rug",
    },
    { n: 1, piece: "Sofa", productId: "sofa-1", name: "Real sofa", url: "javascript:alert(1)" },
    { n: 3, piece: "", productId: "x", name: "Broken" },
  ],
  hotspots: [{ n: 1, piece: "Sofa", productId: "sofa-1", x: 40, y: 60 }],
};
const parsed = parseSavedProjects(JSON.stringify([good, { id: "broken" }, null]));
assert.equal(parsed.length, 1);
assert.equal(parsed[0].items.length, 2);
assert.equal(parsed[0].items[0].piece, "Sofa", "items sort by number");
assert.equal(parsed[0].items[0].url, undefined, "unsafe links are dropped");
assert.equal(parsed[0].items[0].price, undefined, "missing price stays missing");
assert.equal(parsed[0].hotspots.length, 1);
assert.deepEqual(parseSavedProjects("not json"), []);
assert.deepEqual(parseSavedProjects(null), []);

const meta = {
  title: "Warm Minimalist living room",
  style: "Warm Minimalist",
  roomType: "Living room",
  budget: 1000,
  country: "CA",
};
const items = parsed[0].items;

// Text list: real details only, no invented price, honest total.
const text = shoppingListText(meta, items);
assert.ok(text.includes("1. Sofa: Real sofa"));
assert.ok(text.includes("Price on the store page"));
assert.ok(text.includes("2. Rug:"));
assert.ok(text.includes("https://example.com/rug"));
assert.ok(text.includes("Total for the 1 priced pieces above"));
assert.ok(!text.includes("javascript:"));

// CSV list: header, quoted cells, empty price stays empty.
const csv = shoppingListCsv(meta, items);
const rows = csv.trim().split("\r\n");
assert.equal(rows[0], '"Number","Piece","Product","Match","Store","Price","Currency","Link"');
assert.ok(rows[1].startsWith('"1","Sofa","Real sofa","Closest real match","","","",""'));
assert.ok(rows[2].includes('"Wool rug, ""natural"""'), "quotes are escaped");
assert.ok(rows[2].includes('"199.99","CAD"'));

assert.equal(
  downloadFileName("Warm Minimalist living room", "shopping-list"),
  "picturemyroom-warm-minimalist-living-room-shopping-list"
);

// Honest copy: no unbuilt speed or priority promise anywhere in the
// plans, and saved projects are described as staying on the device.
const plans = read("app/Plans.tsx");
assert.ok(!/priority queue/i.test(plans), "plans must not promise a priority queue");
assert.ok(!/faster results|fastest results|more speed/i.test(plans), "plans must not promise speed");
assert.ok(plans.includes("Save your projects on your device"));
assert.ok(plans.includes("do not sync to other devices yet"));
assert.ok(plans.includes("Download your shopping list with store links"));

const studio = read("app/studio/page.tsx");
assert.ok(studio.includes("<SavedProjects"), "studio renders saved projects");
assert.ok(studio.includes("openSavedProject"), "saved projects can reopen");

const panel = read("app/studio/SavedProjects.tsx");
for (const phrase of [
  "Save this design on this device",
  "Download design picture",
  "Download shopping list (CSV)",
  "Download shopping list (text)",
  "Your saved projects on this device",
  "They do not sync to other devices yet",
]) {
  assert.ok(panel.includes(phrase), `saved projects panel missing: ${phrase}`);
}

// No dash connectors in the new copy.
for (const [name, source] of [
  ["app/Plans.tsx", plans],
  ["app/studio/SavedProjects.tsx", panel],
]) {
  assert.ok(!source.includes("—"), `${name} uses an em dash`);
}

console.log("saved-projects tests passed");
