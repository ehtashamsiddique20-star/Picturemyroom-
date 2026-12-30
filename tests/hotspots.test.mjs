// Hotspot and room preservation tests. No network, no spend.
// Tash, 2026-12-27: numbers showed below the picture but not on it,
// and the AI room did not match the uploaded photo.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  aspectRatioFor,
  assignBroadBoxes,
  bestBox,
  fallbackBox,
  parseFlorenceBoxes,
  selectHotspots,
} from "../app/shop-logic.ts";
import { detectHotspots, isAllowedDesignImageUrl } from "../app/detect.ts";
import { roomPreservationPrompt } from "../app/style-definitions.ts";

// Original image pixel space.
let boxes = parseFlorenceBoxes(
  { results: { bboxes: [{ x: 100, y: 300, w: 500, h: 250, label: "sofa" }] }, image: { width: 1024, height: 1024 } },
  "Sofa", 1024, 1024
);
assert.equal(boxes.length, 1);
assert.ok(bestBox("Sofa", boxes), "pixel space sofa plausible");
assert.ok(Math.abs(boxes[0].bw - 48.8) < 1);

// Downscaled annotated image space. This was the silent killer: boxes
// in 512 space divided by 1024 shrank below plausibility minimums.
boxes = parseFlorenceBoxes(
  { results: { bboxes: [{ x: 50, y: 150, w: 250, h: 125, label: "sofa" }] }, image: { width: 512, height: 512 } },
  "Sofa", 1024, 1024
);
assert.ok(bestBox("Sofa", boxes), "annotated space sofa plausible");
assert.ok(Math.abs(boxes[0].bw - 48.8) < 1, `bw ${boxes[0].bw}`);

// 0 to 1000 grid space.
boxes = parseFlorenceBoxes(
  { results: { bboxes: [{ x: 100, y: 300, w: 500, h: 250, label: "sofa" }] } },
  "Sofa", 1280, 960
);
assert.ok(bestBox("Sofa", boxes), "1000 grid sofa plausible");

// Normalised 0 to 1 space.
boxes = parseFlorenceBoxes(
  { results: { bboxes: [{ x: 0.1, y: 0.3, w: 0.5, h: 0.25, label: "sofa" }] } },
  "Sofa", 1280, 960
);
assert.ok(bestBox("Sofa", boxes), "normalised sofa plausible");
assert.ok(Math.abs(boxes[0].bw - 50) < 1);

// Corner format and alternate keys.
boxes = parseFlorenceBoxes(
  { detections: [{ box: [100, 300, 600, 550], label: "sofa" }] },
  "Sofa", 1000, 1000
);
assert.ok(bestBox("Sofa", boxes), "corner format plausible");
boxes = parseFlorenceBoxes(
  { results: { bboxes: [{ x_min: 100, y_min: 300, x_max: 600, y_max: 550, label: "sofa" }] } },
  "Sofa", 1000, 1000
);
assert.ok(bestBox("Sofa", boxes), "x_min format plausible");

// Broad labelled assignment.
const broad = assignBroadBoxes(
  [
    { bx: 10, by: 40, bw: 50, bh: 30, label: "sofa" },
    { bx: 70, by: 45, bw: 18, bh: 28, label: "accent chair" },
    { bx: 20, by: 75, bw: 55, bh: 18, label: "rug" },
    { bx: 85, by: 20, bw: 6, bh: 55, label: "floor lamp" },
  ],
  [
    { piece: "Sofa", productId: "s1" },
    { piece: "Armchair", productId: "a1" },
    { piece: "Rug", productId: "r1" },
    { piece: "Floor lamp", productId: "l1" },
  ]
);
assert.equal(broad.length, 4);
const hotspots = selectHotspots(broad, ["Sofa", "Armchair", "Rug", "Floor lamp"]);
assert.deepEqual(hotspots.map((h) => h.n), [1, 2, 3, 4]);
assert.deepEqual(hotspots.map((h) => h.productId), ["s1", "a1", "r1", "l1"]);
for (const h of hotspots) {
  assert.ok(h.x >= 4 && h.x <= 96 && h.y >= 4 && h.y <= 96);
}

// Room preservation prompt clauses.
const lock = roomPreservationPrompt();
for (const clause of [
  "same room", "camera angle", "perspective", "every window and door",
  "Do not move, resize, add or remove any window or door",
  "Do not change the room shape", "light",
  "wall colour and finish", "floor finish", "curtains hanging on the existing windows",
]) assert.ok(lock.includes(clause), `missing clause: ${clause}`);

// Aspect ratio keeps photo shape.
assert.equal(aspectRatioFor(1280, 960), "4:3");
assert.equal(aspectRatioFor(960, 1280), "3:4");
assert.equal(aspectRatioFor(1920, 1080), "16:9");
assert.equal(aspectRatioFor(0, 0), undefined);

// Studio overlay and marking wiring, render parameters.
const studio = readFileSync(new URL("../app/studio/page.tsx", import.meta.url), "utf8");
assert.ok(studio.includes("/api/detect"), "studio calls detect step");
assert.ok(studio.includes("Mark numbers again, free"), "retry marking button");
assert.ok(studio.includes("Marking the numbers on your picture"), "marking state shown");
assert.ok(!studio.includes("remove ALL existing furniture"), "no rebuild language");
assert.ok(!studio.includes("magazine photo"), "no magazine language");
const render = readFileSync(new URL("../app/api/render/route.ts", import.meta.url), "utf8");
const renderMulti = readFileSync(new URL("../app/render-multi.ts", import.meta.url), "utf8");
assert.ok(renderMulti.includes("enhance_prompt: false"), "prompt enhancement off in both payloads");
assert.ok(render.includes("aspectRatioFor(Number(photoWidth)"), "photo shape sent to render");
assert.ok(render.split("roomPreservationPrompt()").length >= 3, "lock first and last");


// Seedream output shapes, 2026-12-30. Exact products showed with no
// numbers, so every fal output host and nested Florence shape must work.
assert.ok(isAllowedDesignImageUrl("https://v3b.fal.media/files/b/abc/design.png"), "seedream host allowed");
assert.ok(isAllowedDesignImageUrl("https://fal.media/files/design.jpg"), "flux host allowed");
assert.ok(isAllowedDesignImageUrl("https://storage.googleapis.com/falserverless/outputs/design.png"), "fal storage allowed");
assert.ok(!isAllowedDesignImageUrl("https://evil.example/design.png"), "foreign host refused");
assert.ok(!isAllowedDesignImageUrl("http://v3b.fal.media/design.png"), "http refused");
assert.ok(!isAllowedDesignImageUrl("https://user:pass@v3b.fal.media/design.png"), "credentials refused");
assert.ok(!isAllowedDesignImageUrl("https://storage.googleapis.com/other-bucket/design.png"), "other bucket refused");

boxes = parseFlorenceBoxes(
  { output: { results: { bboxes: [{ bbox: { x1: 256, y1: 576, x2: 1536, y2: 1152 }, label: "sofa" }] }, image: { width: 2560, height: 1440 } } },
  "Sofa", 2560, 1440
);
assert.ok(bestBox("Sofa", boxes), "nested seedream size sofa plausible");
assert.ok(Math.abs(boxes[0].bw - 50) < 1, `seedream bw ${boxes[0].bw}`);

// A thin cropped rug fails strict rules but must still get its number.
const thinRug = [{ bx: 15, by: 88, bw: 70, bh: 2.2, label: "rug" }];
assert.equal(bestBox("Rug", thinRug), null, "thin rug rejected by strict rules");
assert.ok(fallbackBox("Rug", thinRug), "thin rug kept by fallback");
assert.equal(fallbackBox("Rug", [{ bx: 0, by: 0, bw: 100, bh: 100, label: "rug" }]), null, "whole picture box refused");

// Unlabelled broad boxes assign by plausibility and never reuse a box.
const unlabelled = assignBroadBoxes(
  [
    { bx: 10, by: 40, bw: 50, bh: 30, label: "" },
    { bx: 70, by: 45, bw: 18, bh: 28, label: "" },
  ],
  [
    { piece: "Sofa", productId: "s1" },
    { piece: "Armchair", productId: "a1" },
  ]
);
assert.equal(unlabelled.length, 2, "unlabelled broad boxes assigned");
assert.notEqual(unlabelled[0].bx, unlabelled[1].bx, "broad box not reused");

// Mocked Florence queue. No network, no spend.
function mockFlorence(handler) {
  const calls = [];
  let seq = 0;
  const fetchFn = async (url, init) => {
    if (String(url).includes("open-vocabulary-detection")) {
      const body = JSON.parse(init.body);
      calls.push(body.text_input);
      const verdict = handler(body.text_input, calls.length);
      if (verdict?.status) return { ok: false, status: verdict.status, json: async () => ({}) };
      const id = ++seq;
      return {
        ok: true,
        status: 200,
        json: async () => ({
          status_url: `https://queue.fal.run/status/${id}`,
          response_url: `https://queue.fal.run/result/${id}`,
        }),
      };
    }
    if (String(url).includes("/status/"))
      return { ok: true, status: 200, json: async () => ({ status: "COMPLETED" }) };
    const id = Number(String(url).split("/").pop());
    const phrase = calls[id - 1] || "";
    const verdict = handler(phrase, id);
    return { ok: true, status: 200, json: async () => verdict?.payload || { results: { bboxes: [] } } };
  };
  return { fetchFn, calls };
}
const noSleep = async () => {};
const seedreamUrl = "https://v3b.fal.media/files/b/abc/seedream-design.png";
const picks8 = [
  ["Sofa", "1"], ["Armchair", "2"], ["Coffee table", "3"], ["Side table", "4"],
  ["Rug", "5"], ["Floor lamp", "6"], ["Wall art", "7"], ["Curtains", "8"],
].map(([piece, productId]) => ({ piece, productId }));

// Broad first call marks every piece on a Seedream size picture.
{
  const broadBoxes = [
    { x: 256, y: 576, w: 1024, h: 432, label: "sofa" },
    { x: 1792, y: 576, w: 460, h: 432, label: "armchair" },
    { x: 640, y: 1008, w: 640, h: 216, label: "coffee table" },
    { x: 1408, y: 864, w: 256, h: 288, label: "side table" },
    { x: 384, y: 1152, w: 1536, h: 216, label: "rug" },
    { x: 2304, y: 288, w: 128, h: 864, label: "floor lamp" },
    { x: 768, y: 144, w: 640, h: 432, label: "wall art" },
    { x: 128, y: 144, w: 384, h: 1008, label: "curtains" },
  ];
  const { fetchFn, calls } = mockFlorence(() => ({
    payload: { results: { bboxes: broadBoxes }, image: { width: 2560, height: 1440 } },
  }));
  const spots = await detectHotspots(seedreamUrl, picks8, "test-key", Date.now() + 30000, 2560, 1440, {
    fetchFn, sleep: noSleep, log: () => {},
  });
  assert.equal(calls.length, 1, "broad call first, no extra calls when all found");
  assert.deepEqual(spots.map((spot) => spot.n), [1, 2, 3, 4, 5, 6, 7, 8], "matching numbers 1 to 8");
  assert.deepEqual(spots.map((spot) => spot.productId), ["1", "2", "3", "4", "5", "6", "7", "8"]);
}

// Broad empty, generic per piece succeeds, transient 500 retries.
{
  let sofaSubmits = 0;
  const { fetchFn } = mockFlorence((phrase) => {
    if (phrase.includes(",")) return { payload: { results: { bboxes: [] } } };
    if (phrase.includes("sofa")) {
      sofaSubmits++;
      if (sofaSubmits === 1) return { status: 500 };
      return { payload: { results: { bboxes: [{ x: 100, y: 400, w: 500, h: 300, label: "sofa" }] }, image: { width: 1000, height: 1000 } } };
    }
    if (phrase.includes("armchair") || phrase.includes("accent chair"))
      return { payload: { results: { bboxes: [{ x: 700, y: 420, w: 180, h: 280, label: "armchair" }] }, image: { width: 1000, height: 1000 } } };
    return { payload: { results: { bboxes: [] } } };
  });
  const spots = await detectHotspots(seedreamUrl, picks8.slice(0, 2), "test-key", Date.now() + 30000, 2560, 1440, {
    fetchFn, sleep: noSleep, log: () => {},
  });
  assert.deepEqual(spots.map((spot) => spot.piece), ["Sofa", "Armchair"], "generic pass recovers missing pieces");
  assert.ok(sofaSubmits >= 2, "transient submit failure retried");
}

// Nothing found returns empty honestly, studio shows retry state.
{
  const { fetchFn } = mockFlorence(() => ({ payload: { results: { bboxes: [] } } }));
  const spots = await detectHotspots(seedreamUrl, picks8.slice(0, 2), "test-key", Date.now() + 30000, 2560, 1440, {
    fetchFn, sleep: noSleep, log: () => {},
  });
  assert.deepEqual(spots, [], "no boxes means no invented numbers");
}
assert.ok(studio.includes("Numbers could not be marked on the picture yet"), "clear zero number state");
assert.ok(studio.includes("resultDims.w, resultDims.h"), "free retry keeps picture dimensions");
assert.ok(studio.includes("attempt < 2"), "automatic marking retry");
assert.ok(studio.includes("naturalWidth"), "dimensions read from picture when render omits them");

console.log("hotspots tests passed");
