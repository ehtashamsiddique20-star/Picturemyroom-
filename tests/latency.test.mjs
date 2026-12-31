// Latency guards. Mocked only, no paid render or detection.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { renderPollDelayMs, seedreamImageSize } from "../app/render-multi.ts";
import { DETECT_POLL_MS } from "../app/detect.ts";

// Adaptive polling notices completion sooner than fixed 2.5s sleeps,
// then backs off so a long model queue is not hammered.
assert.equal(renderPollDelayMs(0), 700);
assert.equal(renderPollDelayMs(9999), 700);
assert.equal(renderPollDelayMs(10000), 1200);
assert.equal(renderPollDelayMs(30000), 2000);
assert.ok(renderPollDelayMs(0) < 2500);
assert.equal(DETECT_POLL_MS, 350);

// Seedream presets are already its smallest quality-safe output class.
// Do not trade exact identity or room detail for a smaller invented size.
assert.equal(seedreamImageSize("4:3"), "landscape_4_3");
assert.equal(seedreamImageSize("3:2"), "auto_2K");

const studio = readFileSync(new URL("../app/studio/page.tsx", import.meta.url), "utf8");
const renderRoute = readFileSync(new URL("../app/api/render/route.ts", import.meta.url), "utf8");
const planRoute = readFileSync(new URL("../app/api/plan/route.ts", import.meta.url), "utf8");
const detectRoute = readFileSync(new URL("../app/api/detect/route.ts", import.meta.url), "utf8");
const android = readFileSync(
  new URL("../../../android-app/src/App.tsx", import.meta.url),
  "utf8"
);

// Image is shown before marking, and marking is background work.
assert.ok(studio.includes("void markNumbers("), "website marking runs in background");
assert.ok(!studio.includes("await markNumbers(data.image"), "website does not block image on marking");
assert.ok(android.includes("void markNumbers("), "Android marking runs in background");
assert.ok(!android.includes("const spots = await markNumbers(result.image"), "Android does not block image on marking");

// Duplicate identical plans are cached on server and both clients.
assert.ok(planRoute.includes("PLAN_CACHE"), "server plan cache");
assert.ok(studio.includes("planCache.current.get"), "website plan cache");
assert.ok(android.includes("planCache.current.get"), "Android plan cache");

// Catalogue indexes are built once per warm server process.
assert.ok(renderRoute.includes("const CATALOGUE_BY_ID"), "render catalogue cache");
assert.ok(detectRoute.includes("const CATALOGUE_BY_ID"), "detect catalogue cache");

// Bria placement numbers never go through Florence detection.
assert.ok(
  renderRoute.includes('outcome.mode === "bria-exact"\n        ? Promise.resolve(outcome.hotspots ?? [])'),
  "Bria skips detection"
);
assert.ok(studio.includes('data.renderMode === "bria-exact"'), "website Bria skip wiring");

// Timing logs carry stage durations only, never photo data or secrets.
for (const source of [studio, renderRoute, planRoute, detectRoute, android]) {
  assert.ok(source.includes("totalMs="), "stage timing log present");
}
assert.ok(!renderRoute.includes("imageUrl=${"), "photo URL is not logged");
assert.ok(!studio.includes("photo=${"), "photo data is not logged");

// Input remains 1280px JPEG on website. This is the quality-safe cap.
assert.ok(studio.includes("const max = 1280"), "website input cap stays 1280");
assert.ok(studio.includes('file.type === "image/jpeg"'), "large PNGs are recompressed");

console.log("latency tests passed");
