// Owner only Nano Banana Pro exact test. Mocked fal queue, no network,
// no paid render. Tash approved a US$5 total test budget, so the gate
// and one output payload are part of the safety contract.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  NANO_BANANA_PRO_ENDPOINT,
  buildNanoBananaProPayload,
  resolveRenderEngine,
  selectProductReferences,
  submitRender,
} from "../app/render-multi.ts";

const picks = [
  { piece: "Sofa", productId: "222", name: "Green Curved Sofa", look: "green curved fabric sofa", colour: "green", claim: "exact" },
  { piece: "Armchair", productId: "444", name: "Grey Chair", look: "grey modern armchair", colour: "grey", claim: "closest" },
  { piece: "Coffee table", productId: "666", name: "Round Table", look: "round slatted coffee table", colour: "brown", claim: "closest" },
];

// Normal visitor refs still exclude closest. Owner Nano refs include
// every valid planned product for a fair same picks comparison.
assert.deepEqual(
  selectProductReferences(picks).map((ref) => ref.pick.piece),
  ["Sofa"]
);
const refs = selectProductReferences(picks, { includeClosest: true, maxReferences: 13 });
assert.deepEqual(
  refs.map((ref) => ref.pick.piece),
  ["Sofa", "Armchair", "Coffee table"]
);

// Payload: room first, all product refs, one 2K output, valid ratio.
const payload = buildNanoBananaProPayload(
  { prompt: "exact lock", imageUrl: "data:image/jpeg;base64,ROOM", aspectRatio: "3:4" },
  refs
);
assert.equal(NANO_BANANA_PRO_ENDPOINT, "https://queue.fal.run/fal-ai/nano-banana-pro/edit");
assert.deepEqual(payload.image_urls, [
  "data:image/jpeg;base64,ROOM",
  "https://picturemyroom.com/products/222.jpg",
  "https://picturemyroom.com/products/444.jpg",
  "https://picturemyroom.com/products/666.jpg",
]);
assert.equal(payload.num_images, 1);
assert.equal(payload.aspect_ratio, "3:4");
assert.equal(payload.resolution, "2K");
assert.equal(payload.output_format, "jpeg");
assert.equal(payload.limit_generations, true);
assert.equal(
  buildNanoBananaProPayload({ prompt: "p", imageUrl: "https://example.com/room.jpg", aspectRatio: "7:5" }, refs).aspect_ratio,
  "auto"
);

// Owner gate: only verified owner plus exact engine value can spend.
assert.equal(resolveRenderEngine("nano-banana-pro", true), "nano-banana-pro");
assert.equal(resolveRenderEngine("nano-banana-pro", false), "seedream");
assert.equal(resolveRenderEngine("nano-banana-pro", undefined), "seedream");
assert.equal(resolveRenderEngine("anything-else", true), "seedream");
assert.equal(resolveRenderEngine(undefined, true), "seedream");

function mockFal(script) {
  const calls = [];
  const fetchFn = async (url, init) => {
    calls.push({ url, body: init?.body ? JSON.parse(init.body) : null });
    const step = script.shift();
    assert.ok(step, `unexpected fetch to ${url}`);
    return {
      ok: step.ok !== false,
      status: step.status || 200,
      json: async () => step.json || {},
    };
  };
  return { fetchFn, calls };
}

const baseOpts = {
  headers: { Authorization: "Key test", "Content-Type": "application/json" },
  engine: "nano-banana-pro",
  nanoBananaPrompt: "nano exact prompt",
  seedreamPrompt: "seedream prompt",
  multiPrompt: "multi prompt",
  singlePrompt: "single prompt",
  imageUrl: "data:image/jpeg;base64,ROOM",
  aspectRatio: "3:4",
  refs,
  deadlineMs: Date.now() + 60000,
  sleep: async () => {},
};

// Nano success: one submit, all refs, renderMode and referenceCount.
{
  const { fetchFn, calls } = mockFal([
    { json: { status_url: "https://queue.fal.run/status/n1", response_url: "https://queue.fal.run/result/n1" } },
    { json: { status: "COMPLETED" } },
    { json: { images: [{ url: "https://fal.media/nano.jpg", width: 1536, height: 2048 }] } },
  ]);
  const out = await submitRender({ ...baseOpts, fetchFn });
  assert.equal(out.mode, "nano-banana-pro");
  assert.equal(out.fallback, false);
  assert.equal(out.referenceCount, 3);
  assert.equal(calls[0].url, NANO_BANANA_PRO_ENDPOINT);
  assert.equal(calls[0].body.prompt, "nano exact prompt");
  assert.equal(calls[0].body.image_urls.length, 4);
  assert.equal(calls.filter((call) => call.url.includes("queue.fal.run/fal-ai")).length, 1);
}

// Nano failure before an image falls back to Seedream. Seedream keeps
// its normal rule and excludes closest refs from exact identity.
{
  const { fetchFn, calls } = mockFal([
    { ok: false, status: 422, json: { detail: "validation error" } },
    { json: { status_url: "https://queue.fal.run/status/n2", response_url: "https://queue.fal.run/result/n2" } },
    { json: { status: "COMPLETED" } },
    { json: { images: [{ url: "https://fal.media/seedream-fallback.jpg", width: 1200, height: 1600 }] } },
  ]);
  const out = await submitRender({ ...baseOpts, fetchFn });
  assert.equal(out.mode, "seedream");
  assert.equal(out.fallback, true);
  assert.equal(out.referenceCount, 1);
  assert.ok(calls[1].url.endsWith("/fal-ai/bytedance/seedream/v4.5/edit"));
  assert.equal(calls[1].body.prompt, "seedream prompt");
  assert.equal(calls[1].body.image_urls.length, 2);
  assert.equal(calls.filter((call) => call.url.includes("queue.fal.run/fal-ai")).length, 2);
}

// Route and Studio wiring: server owner flag decides, button is owner
// only and labels the test cost, current picks are reused unchanged.
const route = readFileSync(new URL("../app/api/render/route.ts", import.meta.url), "utf8");
assert.ok(route.includes("resolveRenderEngine(engine, reservation.usage.owner === true)"));
assert.ok(route.includes("includeClosest: useNano"));
assert.ok(route.includes("surfacePrompt(styleName)"), "Nano style is surfaces only");
assert.ok(route.includes("Exact product lock: place exactly one"));
assert.ok(route.includes("No duplicate seating"));
assert.ok(route.includes("renderMode: outcome.mode"));
assert.ok(route.includes("referenceCount: outcome.referenceCount"));
assert.equal(route.split("reserveDesign(").length - 1, 1, "one reservation covers Nano and fallback");

const studio = readFileSync(new URL("../app/studio/page.tsx", import.meta.url), "utf8");
assert.ok(studio.includes("{usage?.owner ? ("), "Exact Pro button is owner only");
assert.ok(studio.includes("Exact Pro test · about US$0.15"));
assert.ok(studio.includes('runDesign({ engine: "nano-banana-pro" })'));
assert.ok(studio.includes("reuseCurrentPicks"), "same current picks are reused");
assert.ok(studio.includes("opts?.engine && usage?.owner"), "client only sends engine for owner");

console.log("nano-banana-pro tests passed");
