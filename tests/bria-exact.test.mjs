// Owner only Bria Exact test. Mocked fal queue, no network, no paid
// render. Approved test budget is US$5 total, so owner gate, one
// empty room render and one Bria embed are safety contract.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  BRIA_EMBED_ENDPOINT,
  BRIA_OCCLUSION_ORDER,
  briaHotspots,
  briaPlacements,
  buildBriaEmbedPayload,
  resolveRenderEngine,
  selectProductReferences,
  submitBriaExact,
} from "../app/render-multi.ts";

const picks = [
  { piece: "Sofa", productId: "111", name: "Sofa", look: "linen sofa", claim: "exact" },
  { piece: "Armchair", productId: "222", name: "Chair", look: "grey chair", claim: "closest" },
  { piece: "Coffee table", productId: "333", name: "Table", look: "round table", claim: "closest" },
  { piece: "Side table", productId: "444", name: "Side", look: "stone side table", claim: "closest" },
  { piece: "Rug", productId: "555", name: "Rug", look: "beige rug", claim: "exact" },
  { piece: "Floor lamp", productId: "666", name: "Lamp", look: "brass lamp", claim: "exact" },
  { piece: "Wall art", productId: "777", name: "Art", look: "landscape art", claim: "closest" },
  { piece: "Curtains", productId: "888", name: "Curtains", look: "white curtains", claim: "exact" },
];
const refs = selectProductReferences(picks, { includeClosest: true });
assert.equal(refs.length, 8);

// Isolated catalogue image is preferred over hosted scene photo.
const isolated = selectProductReferences(
  [{ piece: "Sofa", productId: "111", imageKind: "isolated", imageUrl: "https://cdn.example.com/sofa-cutout.png" }],
  { includeClosest: true }
);
assert.equal(isolated[0].imageUrl, "https://cdn.example.com/sofa-cutout.png");

// Owner gate.
assert.equal(resolveRenderEngine("bria-exact", true), "bria-exact");
assert.equal(resolveRenderEngine("bria-exact", false), "seedream");
assert.equal(resolveRenderEngine("bria-exact", undefined), "seedream");
assert.equal(resolveRenderEngine("nano-banana-pro", true), "nano-banana-pro");

// Coordinates are pixels, inside canvas, occlusion order rug before
// coffee table and sofa before armchair.
const placements = briaPlacements(refs, 1600, 1200);
assert.deepEqual(placements.map((p) => p.piece), BRIA_OCCLUSION_ORDER);
assert.ok(placements.findIndex((p) => p.piece === "Rug") < placements.findIndex((p) => p.piece === "Coffee table"));
for (const placement of placements) {
  const c = placement.coordinates;
  assert.ok(c.x >= 0 && c.y >= 0 && c.width > 0 && c.height > 0);
  assert.ok(c.x + c.width <= 1600, placement.piece);
  assert.ok(c.y + c.height <= 1200, placement.piece);
}
const portrait = briaPlacements(refs, 1200, 1600);
assert.ok(portrait.every((p) => p.coordinates.x + p.coordinates.width <= 1200));
assert.ok(portrait.every((p) => p.coordinates.y + p.coordinates.height <= 1600));

// Exact Bria schema.
const payload = buildBriaEmbedPayload("https://fal.media/empty.jpg", placements);
assert.equal(BRIA_EMBED_ENDPOINT, "https://queue.fal.run/bria/embed-product");
assert.equal(payload.image_source, "https://fal.media/empty.jpg");
assert.equal(payload.sync_mode, false);
assert.equal(payload.seed, 5555);
assert.equal(payload.products.length, 8);
assert.deepEqual(Object.keys(payload.products[0]).sort(), ["coordinates", "image_source"]);
assert.deepEqual(Object.keys(payload.products[0].coordinates).sort(), ["height", "width", "x", "y"]);

// Hotspots derive from boxes and canonical piece order.
const ordered = ["Sofa", "Armchair", "Coffee table", "Side table", "Rug", "Floor lamp", "Wall art", "Curtains"];
const spots = briaHotspots(placements, 1600, 1200, ordered);
assert.deepEqual(spots.map((s) => s.n), [1, 2, 3, 4, 5, 6, 7, 8]);
assert.deepEqual(spots.map((s) => s.piece), ordered);
for (const spot of spots) {
  assert.ok(spot.x >= 8 && spot.x <= 92 && spot.y >= 8 && spot.y <= 92);
  assert.ok(spot.bw > 0 && spot.bh > 0);
}

function mockFal(script) {
  const calls = [];
  const fetchFn = async (url, init) => {
    calls.push({ url, body: init?.body ? JSON.parse(init.body) : null });
    const step = script.shift();
    assert.ok(step, `unexpected fetch to ${url}`);
    return { ok: step.ok !== false, status: step.status || 200, json: async () => step.json || {} };
  };
  return { fetchFn, calls };
}
const baseOpts = {
  headers: { Authorization: "Key test", "Content-Type": "application/json" },
  emptyRoomPrompt: "empty styled shell, no furniture",
  imageUrl: "data:image/jpeg;base64,ROOM",
  aspectRatio: "4:3",
  refs,
  orderedPieces: ordered,
  photoWidth: 1600,
  photoHeight: 1200,
  deadlineMs: Date.now() + 60000,
  sleep: async () => {},
};

// Success: Seedream empty room first with no product refs, then Bria.
{
  const { fetchFn, calls } = mockFal([
    { json: { status_url: "https://queue.fal.run/status/e1", response_url: "https://queue.fal.run/result/e1" } },
    { json: { status: "COMPLETED" } },
    { json: { images: [{ url: "https://fal.media/empty.jpg", width: 1600, height: 1200 }] } },
    { json: { status_url: "https://queue.fal.run/status/b1", response_url: "https://queue.fal.run/result/b1" } },
    { json: { status: "COMPLETED" } },
    { json: { image: { url: "https://fal.media/bria.jpg", width: 1600, height: 1200 }, seed: 5555 } },
  ]);
  const out = await submitBriaExact({ ...baseOpts, fetchFn });
  assert.equal(out.mode, "bria-exact");
  assert.equal(out.fallback, false);
  assert.equal(out.referenceCount, 8);
  assert.equal(out.hotspots.length, 8);
  assert.equal(out.placements.length, 8);
  assert.ok(calls[0].url.endsWith("/fal-ai/bytedance/seedream/v4.5/edit"));
  assert.deepEqual(calls[0].body.image_urls, ["data:image/jpeg;base64,ROOM"]);
  assert.equal(calls[3].url, BRIA_EMBED_ENDPOINT);
  assert.equal(calls[3].body.image_source, "https://fal.media/empty.jpg");
  assert.equal(calls[3].body.products.length, 8);
}

// Bria failure before image throws, route fallback contract applies.
{
  const { fetchFn } = mockFal([
    { json: { status_url: "https://queue.fal.run/status/e2", response_url: "https://queue.fal.run/result/e2" } },
    { json: { status: "COMPLETED" } },
    { json: { images: [{ url: "https://fal.media/empty.jpg", width: 1600, height: 1200 }] } },
    { ok: false, status: 422, json: { detail: "validation error" } },
  ]);
  await assert.rejects(() => submitBriaExact({ ...baseOpts, fetchFn }));
}

// Route and Studio wiring.
const route = readFileSync(new URL("../app/api/render/route.ts", import.meta.url), "utf8");
assert.ok(route.includes("resolveRenderEngine(engine, reservation.usage.owner === true)"));
assert.ok(route.includes("submitBriaExact"));
assert.ok(route.includes("emptyRoomPrompt"));
assert.ok(route.includes("Remove every movable item"));
assert.ok(route.includes("outcome.mode === \"bria-exact\" && outcome.hotspots"));
assert.ok(route.includes("placements: outcome.placements"));
assert.ok(route.includes("stage=fallback status=no-image"));
assert.equal(route.split("reserveDesign(").length - 1, 1, "one reservation covers Bria and fallback");

const studio = readFileSync(new URL("../app/studio/page.tsx", import.meta.url), "utf8");
assert.ok(studio.includes("Bria Exact test · about US$0.08"));
assert.ok(studio.includes('runDesign({ engine: "bria-exact" })'));
assert.ok(studio.includes('data.renderMode === "bria-exact"'));
assert.ok(studio.includes("opts?.engine && usage?.owner"));

console.log("bria-exact tests passed");
