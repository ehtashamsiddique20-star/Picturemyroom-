// Multi reference rendering tests. Mocked fal responses, no network, no spend.
// Tash, 2026-12-27: dots and room were fine, but the pictured furniture
// was far from the product the link opens.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  MAX_MULTI_ROOM_DATA_URI,
  MAX_PRODUCT_REFERENCES,
  buildMultiPayload,
  buildSeedreamPayload,
  buildSinglePayload,
  seedreamImageSize,
  multiInputsUsable,
  productImageUrl,
  referencePrompt,
  selectProductReferences,
  submitRender,
} from "../app/render-multi.ts";

const picks = [
  { piece: "Curtains", productId: "111", name: "Linen Curtains", look: "cream linen curtains", colour: "cream" },
  { piece: "Sofa", productId: "222", name: "Green Curved Sofa", look: "green curved fabric sofa", colour: "green" },
  { piece: "Wall art", productId: "333", name: "Red Art", look: "red framed art", colour: "red" },
  { piece: "Armchair", productId: "444", name: "Boucle Chair", look: "white boucle armchair", colour: "white" },
  { piece: "Rug", productId: "555", name: "Beige Rug", look: "beige woven rug", colour: "beige" },
  { piece: "Coffee table", productId: "666", name: "Oak Table", look: "oak coffee table", colour: "brown" },
  { piece: "Floor lamp", productId: "777", name: "Rust Lamp", look: "rust floor lamp", colour: "rust" },
  { piece: "Side table", productId: "888", name: "Gold Table", look: "gold side table", colour: "gold" },
];

// Seedream takes 10 inputs, room plus nine products, so all eight
// planned pieces get a reference, hero priority order.
const refs = selectProductReferences(picks);
assert.equal(MAX_PRODUCT_REFERENCES, 9);
assert.equal(refs.length, 8);
assert.deepEqual(
  refs.map((r) => r.pick.piece),
  ["Sofa", "Armchair", "Rug", "Coffee table", "Side table", "Floor lamp", "Curtains", "Wall art"]
);
assert.equal(refs[0].imageUrl, "https://picturemyroom.com/products/222.jpg");

// Bedroom shape: no sofa planned, armchair leads, curtains take a slot.
const bedroomRefs = selectProductReferences(
  picks.filter((p) => ["Armchair", "Rug", "Side table", "Floor lamp", "Curtains", "Wall art"].includes(p.piece))
);
assert.deepEqual(
  bedroomRefs.map((r) => r.pick.piece),
  ["Armchair", "Rug", "Side table", "Floor lamp", "Curtains", "Wall art"]
);

// Forged or missing ids never become reference images.
assert.equal(productImageUrl("../../etc/passwd"), null);
assert.equal(productImageUrl("https://evil.example/x.jpg"), null);
assert.equal(productImageUrl(undefined), null);
assert.equal(selectProductReferences([{ piece: "Sofa", productId: "12a" }]).length, 0);

// Prompt mapping: Image 1 room, then products in reference order.
const prompt = referencePrompt(refs);
assert.ok(prompt.includes("Image 1 is the room photo"));
assert.ok(prompt.includes("Image 2 is the exact sofa"));
assert.ok(prompt.includes("green curved fabric sofa"));
assert.ok(prompt.includes("Image 3 is the exact armchair"));
assert.ok(prompt.includes("Image 6 is the exact side table"));
assert.ok(prompt.includes("Image 9 is the exact wall art"));
assert.ok(!prompt.includes("Image 10"), "room plus eight pieces maps to nine images");
assert.ok(prompt.includes("Photorealistic"));
assert.ok(prompt.includes("same walls, windows, doors, ceiling, camera angle"));
assert.equal(referencePrompt([]), "");

// Payloads: multi carries image_urls room first, single keeps image_url.
const multi = buildMultiPayload(
  { prompt: "p", imageUrl: "data:image/jpeg;base64,ROOM", aspectRatio: "4:3" },
  refs
);
assert.equal(multi.image_urls[0], "data:image/jpeg;base64,ROOM");
assert.equal(multi.image_urls.length, 9);
assert.equal(multi.image_urls[1], "https://picturemyroom.com/products/222.jpg");
assert.equal(multi.num_images, 1);
assert.ok(!("image_url" in multi));
const single = buildSinglePayload({ prompt: "p", imageUrl: "data:image/jpeg;base64,ROOM", aspectRatio: "4:3" });
assert.equal(single.image_url, "data:image/jpeg;base64,ROOM");
assert.ok(!("image_urls" in single));

// Seedream payload: exact fal schema fields only, all refs, enum size.
const seed = buildSeedreamPayload(
  { prompt: "p", imageUrl: "data:image/jpeg;base64,ROOM", aspectRatio: "4:3" },
  refs
);
assert.deepEqual(Object.keys(seed).sort(), [
  "enable_safety_checker",
  "image_size",
  "image_urls",
  "max_images",
  "num_images",
  "prompt",
  "sync_mode",
]);
assert.equal(seed.image_urls.length, 9, "room plus all eight product references");
assert.equal(seed.image_urls[0], "data:image/jpeg;base64,ROOM");
assert.equal(seed.image_size, "landscape_4_3");
assert.equal(seed.num_images, 1);
assert.equal(seed.max_images, 1);
assert.equal(seedreamImageSize("16:9"), "landscape_16_9");
assert.equal(seedreamImageSize("3:4"), "portrait_4_3");
assert.equal(seedreamImageSize("1:1"), "square_hd");
assert.equal(seedreamImageSize("3:2"), "auto_2K");
assert.equal(seedreamImageSize(undefined), "auto_2K");

// Mocked fal queue.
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
const noSleep = async () => {};
const baseOpts = {
  headers: { Authorization: "Key test", "Content-Type": "application/json" },
  seedreamPrompt: "seedream prompt",
  multiPrompt: "multi prompt",
  singlePrompt: "single prompt",
  imageUrl: "data:image/jpeg;base64,ROOM",
  aspectRatio: "4:3",
  refs,
  deadlineMs: Date.now() + 60000,
  sleep: noSleep,
};

// Seedream success first: one submit, poll, result, all refs.
{
  const { fetchFn, calls } = mockFal([
    { json: { status_url: "https://queue.fal.run/status/1", response_url: "https://queue.fal.run/result/1" } },
    { json: { status: "COMPLETED" } },
    { json: { images: [{ url: "https://fal.media/design.jpg", width: 1024, height: 768 }] } },
  ]);
  const out = await submitRender({ ...baseOpts, fetchFn });
  assert.equal(out.mode, "seedream");
  assert.equal(out.fallback, false);
  assert.equal(out.referenceCount, 8);
  assert.equal(out.imageUrl, "https://fal.media/design.jpg");
  assert.ok(calls[0].url.endsWith("/fal-ai/bytedance/seedream/v4.5/edit"));
  assert.equal(calls[0].body.image_urls.length, 9);
  assert.equal(calls[0].body.prompt, "seedream prompt");
  assert.equal(calls[0].body.image_size, "landscape_4_3");
}

// Seedream rejection falls back to Flux multi with five hero refs.
{
  const { fetchFn, calls } = mockFal([
    { ok: false, status: 422, json: { detail: "validation error" } },
    { json: { status_url: "https://queue.fal.run/status/2", response_url: "https://queue.fal.run/result/2" } },
    { json: { status: "COMPLETED" } },
    { json: { images: [{ url: "https://fal.media/fallback.jpg", width: 800, height: 600 }] } },
  ]);
  const out = await submitRender({ ...baseOpts, fetchFn });
  assert.equal(out.mode, "multi");
  assert.equal(out.fallback, true);
  assert.equal(out.referenceCount, 5);
  assert.ok(calls[1].url.endsWith("/fal-ai/flux-pro/kontext/multi"));
  assert.equal(calls[1].body.image_urls.length, 6, "room plus five hero references");
  assert.equal(calls[1].body.prompt, "multi prompt");
  assert.equal(calls.filter((c) => c.url.includes("queue.fal.run/fal-ai")).length, 2);
}

// Tash screenshot, 2026-12-27: multi accepted then FAILED with a data
// URI room photo. It must fall back to single and succeed, counted once
// by the caller reservation, with the failure stage logged.
{
  const logs = [];
  const { fetchFn, calls } = mockFal([
    { json: { status_url: "https://queue.fal.run/status/3", response_url: "https://queue.fal.run/result/3" } },
    { json: { status: "FAILED", detail: "image_urls could not be read" } },
    { json: { status_url: "https://queue.fal.run/status/3a", response_url: "https://queue.fal.run/result/3a" } },
    { json: { status: "FAILED", detail: "multi failed" } },
    { json: { status_url: "https://queue.fal.run/status/3b", response_url: "https://queue.fal.run/result/3b" } },
    { json: { status: "COMPLETED" } },
    { json: { images: [{ url: "https://fal.media/recovered.jpg", width: 1024, height: 768 }] } },
  ]);
  const out = await submitRender({ ...baseOpts, fetchFn, log: (m) => logs.push(m) });
  assert.equal(out.mode, "single");
  assert.equal(out.fallback, true);
  assert.equal(out.imageUrl, "https://fal.media/recovered.jpg");
  assert.equal(calls.filter((c) => c.url.includes("queue.fal.run/fal-ai")).length, 3);
  assert.ok(calls[4].url.endsWith("/fal-ai/flux-pro/kontext"));
  assert.equal(calls[4].body.image_url, "data:image/jpeg;base64,ROOM");
  assert.ok(logs.some((l) => l.includes("mode=seedream stage=poll status=FAILED")));
  assert.ok(logs.some((l) => l.includes("mode=multi stage=poll status=FAILED")));
  assert.ok(!logs.join(" ").includes("base64,ROOM"), "photo data never logged");
}

// Multi completed with no image also falls back. Both failing gives an
// honest final error with no false count claim.
{
  const { fetchFn } = mockFal([
    { json: { status_url: "https://queue.fal.run/status/3c", response_url: "https://queue.fal.run/result/3c" } },
    { json: { status: "COMPLETED" } },
    { json: { images: [] } },
    { json: { status_url: "https://queue.fal.run/status/3c2", response_url: "https://queue.fal.run/result/3c2" } },
    { json: { status: "COMPLETED" } },
    { json: { images: [] } },
    { json: { status_url: "https://queue.fal.run/status/3d", response_url: "https://queue.fal.run/result/3d" } },
    { json: { status: "FAILED" } },
  ]);
  await assert.rejects(
    () => submitRender({ ...baseOpts, fetchFn }),
    (err) => {
      assert.ok(err.message.includes("could not finish this design"));
      assert.ok(!err.message.includes("count was given back"), "route adds that only after confirmed release");
      assert.ok(!err.message.includes("Sign in"));
      return true;
    }
  );
}

// Seedream timeout falls back to multi inside the overall deadline.
{
  let clock = 1000000;
  const { fetchFn, calls } = mockFal([
    { json: { status_url: "https://queue.fal.run/status/3e", response_url: "https://queue.fal.run/result/3e" } },
    { json: { status: "IN_PROGRESS" } },
    { json: { status: "IN_PROGRESS" } },
    { json: { status: "IN_PROGRESS" } },
    { json: { status: "IN_PROGRESS" } },
    ...Array.from({ length: 12 }, () => ({ json: { status: "IN_PROGRESS" } })),
    { json: { status_url: "https://queue.fal.run/status/3f", response_url: "https://queue.fal.run/result/3f" } },
    { json: { status: "COMPLETED" } },
    { json: { images: [{ url: "https://fal.media/after-timeout.jpg", width: 800, height: 600 }] } },
  ]);
  const out = await submitRender({
    ...baseOpts,
    fetchFn,
    deadlineMs: clock + 20000,
    now: () => clock,
    sleep: async (ms) => { clock += ms; },
  });
  assert.equal(out.mode, "multi");
  assert.equal(out.fallback, true);
  assert.equal(out.imageUrl, "https://fal.media/after-timeout.jpg");
  assert.equal(calls.filter((c) => c.url.includes("queue.fal.run/fal-ai")).length, 2);
}

// Input normalisation: normal data URI room is usable, a huge one goes
// straight to the proven single endpoint, forged refs never qualify.
assert.equal(multiInputsUsable("data:image/jpeg;base64,ROOM", refs), true);
assert.equal(
  multiInputsUsable(`data:image/jpeg;base64,${"A".repeat(MAX_MULTI_ROOM_DATA_URI)}`, refs),
  false
);
assert.equal(multiInputsUsable("https://example.com/room.jpg", refs), true);
assert.equal(multiInputsUsable("data:image/jpeg;base64,ROOM", []), false);

// No references: straight to single, never multi.
{
  const { fetchFn, calls } = mockFal([
    { json: { status_url: "https://queue.fal.run/status/4", response_url: "https://queue.fal.run/result/4" } },
    { json: { status: "COMPLETED" } },
    { json: { images: [{ url: "https://fal.media/plain.jpg", width: 640, height: 480 }] } },
  ]);
  const out = await submitRender({ ...baseOpts, refs: [], fetchFn });
  assert.equal(out.mode, "single");
  assert.ok(calls[0].url.endsWith("/fal-ai/flux-pro/kontext"));
}

// Route wiring: one reservation, available catalogue check before refs,
// reference prompt in multi prompt, single prompt unchanged.
const route = readFileSync(new URL("../app/api/render/route.ts", import.meta.url), "utf8");
assert.equal(route.split("reserveDesign(").length - 1, 1, "design reserved exactly once");
assert.ok(route.includes("p.available !== false"), "unavailable products excluded before references");
assert.ok(route.includes("selectProductReferences(validPicks, {"));
assert.ok(route.includes("referencePrompt(refs)"));
assert.ok(route.includes("seedreamPrompt"), "Seedream prompt wired in route");
assert.ok(route.includes("seedreamRefs.slice(0, 5)"), "Flux multi prompt maps only sent hero refs");
assert.ok(route.includes("singlePrompt: fullPrompt"));
assert.ok(route.includes("roomPreservationPrompt()"), "room preservation kept");

console.log("multi-reference tests passed");

// Header auth state and Studio error copy, Tash screenshots 2026-12-27.
const header = readFileSync(new URL("../app/Header.tsx", import.meta.url), "utf8");
assert.ok(header.includes("onAuthStateChange"), "header follows magic link and sign out");
assert.ok(header.includes("getSession"), "header reads the real session");
assert.ok(header.includes('owner ? "Owner" : "Account"'), "signed in label is Owner or Account");
assert.ok(header.includes("Sign out"), "signed in header offers sign out");
assert.ok(header.includes("nav-auth-placeholder"), "no wrong Sign in flash while session loads");
assert.ok(
  header.indexOf('authState === "unknown"') < header.indexOf(">Sign in</a>"),
  "Sign in only renders after the session is known signed out"
);
const studio = readFileSync(new URL("../app/studio/page.tsx", import.meta.url), "utf8");
assert.ok(
  studio.includes("{!usage?.signedIn ? <> <a href=\"/login\">Sign in</a>"),
  "design error hides Sign in for signed in and owner visitors"
);
const guardrails = readFileSync(new URL("../app/guardrails.ts", import.meta.url), "utf8");
assert.ok(guardrails.includes("Promise<boolean>"), "reservation release is confirmed before claiming it");
