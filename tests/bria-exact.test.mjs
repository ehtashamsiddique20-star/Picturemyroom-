// Owner only Bria Exact test. Mocked fal queue, no network, no paid
// render. Approved test budget is US$5 total, so owner gate, one
// empty room render and one Bria embed are safety contract.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  BRIA_CUTOUT_ENDPOINT,
  BRIA_EMBED_ENDPOINT,
  BRIA_OCCLUSION_ORDER,
  briaHotspots,
  briaPlacements,
  buildBriaCutoutPayload,
  buildBriaEmbedPayload,
  clearBriaCutoutCache,
  resolveBriaCanvasDimensions,
  resolveRenderEngine,
  scaleBriaPlacements,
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
assert.equal(resolveRenderEngine("bria-exact", true), "seedream");
assert.equal(resolveRenderEngine("bria-exact", true, true), "bria-exact");
assert.equal(resolveRenderEngine("bria-exact", false), "seedream");
assert.equal(resolveRenderEngine("bria-exact", undefined), "seedream");
assert.equal(resolveRenderEngine("nano-banana-pro", true), "seedream");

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

// Dimension scaling: empty room pixels win over photo pixels.
assert.deepEqual(resolveBriaCanvasDimensions(2048, 1536, 1600, 1200), {
  width: 2048, height: 1536, source: "empty-room",
});
assert.deepEqual(resolveBriaCanvasDimensions(0, 0, 1200, 1600), {
  width: 1536, height: 2048, source: "photo-aspect",
});
const scaled = scaleBriaPlacements(placements, 1600, 1200, 2048, 1536);
assert.ok(scaled.every((p) => p.coordinates.x + p.coordinates.width <= 2048));
assert.ok(scaled.every((p) => p.coordinates.y + p.coordinates.height <= 1536));
assert.equal(scaled.find((p) => p.piece === "Sofa").coordinates.x, Math.round(0.23 * 2048));

// Guided cutout schema.
const cutoutPayload = buildBriaCutoutPayload(refs[0]);
assert.equal(BRIA_CUTOUT_ENDPOINT, "https://queue.fal.run/fal-ai/bria/background/remove");
assert.equal(cutoutPayload.image_url, refs[0].imageUrl);
assert.ok(cutoutPayload.prompt.includes("only the sofa product"));
assert.equal(cutoutPayload.sync_mode, false);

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

// Smart mocked fal queue. Cutouts run in parallel, embeds batch by two.
function mockBriaFal({ unchangedFirstBatch = false, unchangedAlways = false } = {}) {
  const calls = [];
  let embedIndex = 0;
  const fetchFn = async (url, init) => {
    const body = init?.body ? JSON.parse(init.body) : null;
    calls.push({ url, body });
    const reply = (json, ok = true, status = 200) => ({ ok, status, json: async () => json });
    if (url.includes("/status/")) return reply({ status: "COMPLETED" });
    if (url.includes("/result/empty")) {
      return reply({ images: [{ url: "https://fal.media/empty.jpg", width: 2048, height: 1536 }] });
    }
    if (url.includes("/result/cutout")) {
      const id = url.split("/").pop();
      return reply({ image: { url: `https://fal.media/cutout-${id}.png`, width: 800, height: 800 } });
    }
    if (url.includes("/result/embed")) {
      embedIndex += 1;
      const unchanged = unchangedAlways || (unchangedFirstBatch && embedIndex === 1);
      return reply({
        image: {
          url: unchanged ? "https://fal.media/empty.jpg" : `https://fal.media/embed-${embedIndex}.jpg`,
          width: 2048,
          height: 1536,
        },
        seed: 5555,
      });
    }
    if (url.endsWith("/fal-ai/bytedance/seedream/v4.5/edit")) {
      return reply({ status_url: "https://queue.fal.run/status/empty", response_url: "https://queue.fal.run/result/empty" });
    }
    if (url === BRIA_CUTOUT_ENDPOINT) {
      const id = body.image_url.split("/").pop().replace(".jpg", "");
      return reply({ status_url: `https://queue.fal.run/status/cutout-${id}`, response_url: `https://queue.fal.run/result/cutout-${id}` });
    }
    if (url === BRIA_EMBED_ENDPOINT) {
      const id = calls.filter((c) => c.url === BRIA_EMBED_ENDPOINT).length;
      return reply({ status_url: `https://queue.fal.run/status/embed-${id}`, response_url: `https://queue.fal.run/result/embed-${id}` });
    }
    throw new Error(`unexpected fetch ${url}`);
  };
  return { fetchFn, calls };
}

// Success: empty room dimensions drive coordinates, scene photos are
// cut out first, products embed in batches of two.
{
  clearBriaCutoutCache();
  const { fetchFn, calls } = mockBriaFal();
  const out = await submitBriaExact({ ...baseOpts, fetchFn });
  assert.equal(out.mode, "bria-exact");
  assert.equal(out.embeddedCount, 8);
  assert.equal(out.cutoutCount, 8);
  assert.equal(out.briaBatchCount, 4);
  assert.equal(out.emptyRoomWidth, 2048);
  assert.equal(out.emptyRoomHeight, 1536);
  assert.equal(out.hotspots.length, 8);
  assert.ok(out.placements.every((p) => p.imageKind === "cutout"));
  assert.ok(out.placements.every((p) => p.coordinates.x + p.coordinates.width <= 2048));
  const embeds = calls.filter((c) => c.url === BRIA_EMBED_ENDPOINT);
  assert.equal(embeds.length, 4);
  assert.ok(embeds.every((c) => c.body.products.length === 2));
  assert.ok(embeds[0].body.products.every((p) => p.image_source.includes("cutout-")));
  assert.equal(embeds[1].body.image_source, "https://fal.media/embed-1.jpg");

  // Cache: second run reuses cutouts, no new cutout spend.
  const second = mockBriaFal();
  const out2 = await submitBriaExact({ ...baseOpts, fetchFn: second.fetchFn });
  assert.equal(out2.embeddedCount, 8);
  assert.equal(second.calls.filter((c) => c.url === BRIA_CUTOUT_ENDPOINT).length, 0);
}

// Isolated catalogue image skips cutout.
{
  clearBriaCutoutCache();
  const isolatedRefs = selectProductReferences(
    [{ piece: "Sofa", productId: "111", imageKind: "isolated", imageUrl: "https://cdn.example.com/sofa-cutout.png" }],
    { includeClosest: true }
  );
  const { fetchFn, calls } = mockBriaFal();
  const out = await submitBriaExact({ ...baseOpts, refs: isolatedRefs, orderedPieces: ["Sofa"], fetchFn });
  assert.equal(out.embeddedCount, 1);
  assert.equal(out.cutoutCount, 0);
  assert.equal(calls.filter((c) => c.url === BRIA_CUTOUT_ENDPOINT).length, 0);
  assert.equal(calls.find((c) => c.url === BRIA_EMBED_ENDPOINT).body.products[0].image_source, "https://cdn.example.com/sofa-cutout.png");
}

// Unchanged first batch retries as singletons and then succeeds.
{
  clearBriaCutoutCache();
  const { fetchFn, calls } = mockBriaFal({ unchangedFirstBatch: true });
  const out = await submitBriaExact({ ...baseOpts, fetchFn });
  assert.equal(out.embeddedCount, 8);
  const embeds = calls.filter((c) => c.url === BRIA_EMBED_ENDPOINT);
  assert.equal(embeds[0].body.products.length, 2);
  assert.equal(embeds[1].body.products.length, 1);
  assert.equal(embeds[2].body.products.length, 1);
}

// Unchanged output after singleton retry is honest failure, never an
// empty exact design.
{
  clearBriaCutoutCache();
  const { fetchFn } = mockBriaFal({ unchangedAlways: true });
  await assert.rejects(() => submitBriaExact({ ...baseOpts, fetchFn }), /unchanged-output/);
}

// Route and Studio wiring.
const route = readFileSync(new URL("../app/api/render/route.ts", import.meta.url), "utf8");
assert.ok(route.includes("ALLOW_EXPENSIVE_EXACT_TEST"));
assert.ok(route.includes("submitBriaExact"));
assert.ok(route.includes("emptyRoomPrompt"));
assert.ok(route.includes("Remove every movable item"));
assert.ok(route.includes("outcome.mode === \"bria-exact\"\n        ? Promise.resolve(outcome.hotspots ?? [])"));
assert.ok(route.includes("placements: outcome.placements"));
assert.ok(route.includes("stage=failed status=honest-failure"));
assert.ok(route.includes("embeddedCount: outcome.embeddedCount"));
assert.ok(route.includes("verifyImageBytes: true"));
assert.equal(route.split("reserveDesign(").length - 1, 1, "one reservation covers Bria and fallback");

const studio = readFileSync(new URL("../app/studio/page.tsx", import.meta.url), "utf8");
assert.ok(!studio.includes("Bria Exact test"), "Bria button removed to prevent accidental spend");
assert.ok(studio.includes("Bria embedded ${embeddedCount} of ${shoppingPieces.length} exact pieces"));
assert.ok(!studio.includes('engine: "bria-exact"'), "Studio never sends Bria engine");
assert.ok(studio.includes('data.renderMode === "bria-exact"'));


console.log("bria-exact tests passed");
