// Honest loading patience tests. No network, no spend.
// Run: node --experimental-strip-types tests/loading-patience.test.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  LOADING_HEADLINE,
  formatElapsed,
  loadingReassurance,
  loadingStageIndex,
  visibleLoadingStages,
} from "../app/loading-progress.ts";

const root = new URL("../", import.meta.url);
const read = (path) => readFileSync(new URL(path, root), "utf8");
const studio = read("app/studio/page.tsx");
const android = read("../../android-app/src/App.tsx");
const androidHelper = read("../../android-app/src/loading-progress.ts");
const webHelper = read("app/loading-progress.ts");

assert.equal(
  LOADING_HEADLINE,
  "Your beautiful design is coming. This usually takes 30 to 90 seconds. Please keep this page open and do not go back."
);
assert.deepEqual(
  visibleLoadingStages(false).map((stage) => stage.label),
  [
    "Planning real products",
    "Designing your room",
    "Marking numbers",
    "Finishing touches",
  ]
);
assert.deepEqual(
  visibleLoadingStages(true).map((stage) => stage.label),
  [
    "Planning real products",
    "Designing your room",
    "Placing exact pieces",
    "Finishing touches",
  ]
);
assert.equal(loadingStageIndex("planning"), 0);
assert.equal(loadingStageIndex("marking"), 2);
assert.equal(loadingStageIndex("placing", true), 2);
assert.equal(loadingStageIndex("finishing"), 3);
assert.equal(formatElapsed(0), "0 seconds");
assert.equal(formatElapsed(70), "1 minute 10 seconds");
assert.notEqual(loadingReassurance(0), loadingReassurance(6));
assert.equal(loadingReassurance(30), loadingReassurance(0));
assert.equal(androidHelper, webHelper, "Android and website loading copy must match");

for (const [name, source] of [
  ["website", studio],
  ["Android", android],
]) {
  assert.ok(source.includes("LOADING_HEADLINE"), `${name} missing patience headline`);
  assert.ok(source.includes("Time so far: {formatElapsed(secs)}"), `${name} missing elapsed timer`);
  assert.ok(source.includes("visibleLoadingStages"), `${name} missing staged steps`);
  assert.ok(source.includes("loadingReassurance(secs)"), `${name} missing rotating reassurance`);
  assert.ok(source.includes('setLoadStage("planning")'), `${name} missing planning stage`);
  assert.ok(source.includes('"designing"'), `${name} missing designing stage`);
  assert.ok(source.includes('"marking"'), `${name} missing marking stage`);
  assert.ok(source.includes('setLoadStage("finishing")'), `${name} missing finishing stage`);
  assert.ok(!source.includes("Good designs take a few seconds"), `${name} still promises a few seconds`);
  assert.ok(!source.includes("usually takes\n              under a minute"), `${name} still promises under a minute`);
  assert.ok(!/loadingPanel[\s\S]{0,1200}%/.test(source), `${name} loading panel must not show a fake percent`);
}

assert.ok(studio.includes('setLoadStage(opts?.engine === "bria-exact" ? "placing" : "designing")'));
assert.ok(studio.includes('window.addEventListener("beforeunload", warnBeforeLeaving)'));
assert.ok(studio.includes("if (!busy && !marking) return;"));
assert.ok(studio.includes("disabled={!photo || busy}"), "website duplicate create must stay disabled");
assert.ok(android.includes("disabled={!photo || busy}"), "Android duplicate create must stay disabled");
assert.ok(android.includes('disabled={busy} onClick={() => takePhoto("camera")}'));
assert.ok(android.includes('disabled={busy} onClick={() => takePhoto("gallery")}'));

for (const path of ["app/page.tsx", "app/layout.tsx", "app/opengraph-image.tsx"]) {
  const text = read(path);
  assert.ok(!text.includes("in seconds"), `${path} still promises seconds`);
  assert.ok(!text.includes("few seconds"), `${path} still promises a few seconds`);
}

console.log("Loading patience tests passed: honest 30 to 90 seconds, real stages, elapsed timer, rotating reassurance, no fake percent, leave warning and duplicate protection.");
