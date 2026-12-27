// Hotspot and room preservation tests. No network, no spend.
// Tash, 2026-12-27: numbers showed below the picture but not on it,
// and the AI room did not match the uploaded photo.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  aspectRatioFor,
  assignBroadBoxes,
  bestBox,
  parseFlorenceBoxes,
  selectHotspots,
} from "../app/shop-logic.ts";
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

console.log("hotspots tests passed");
