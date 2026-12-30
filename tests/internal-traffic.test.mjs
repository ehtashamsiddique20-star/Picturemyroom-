// Internal traffic exclusion tests. No network, no analytics hit.
// Run: node tests/internal-traffic.test.mjs
//
// Our own views must never count in Google Analytics. Local hosts,
// Vercel preview hosts, the internal link, the saved internal flag
// and signed in owner accounts are all excluded, and the consent
// banner never shows for internal traffic. Real visitors keep the
// existing consent behaviour.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  INTERNAL_STORAGE_KEY,
  cleanInternalParam,
  internalParamAction,
  isInternalHostname,
  isInternalTraffic,
} from "../app/internal-traffic.ts";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
const consent = read("../app/AnalyticsConsent.tsx");

// Local and preview hosts are internal. The real site is not.
for (const host of [
  "localhost",
  "app.localhost",
  "127.0.0.1",
  "::1",
  "picturemyroom123.vercel.app",
  "picturemyroom-git-staging.vercel.app",
]) {
  assert.equal(isInternalHostname(host), true, `${host} must be internal`);
}
for (const host of ["picturemyroom.com", "www.picturemyroom.com", "notvercel.app", "vercel.app.evil.com"]) {
  assert.equal(isInternalHostname(host), false, `${host} must stay real traffic`);
}

// The internal link marks, the clear link clears, anything else does
// nothing.
assert.equal(INTERNAL_STORAGE_KEY, "pmr.internalTraffic.v1");
assert.equal(internalParamAction("?pmr_internal=1"), "mark");
assert.equal(internalParamAction("?pmr_internal=0"), "clear");
assert.equal(internalParamAction("?pmr_internal=yes"), null);
assert.equal(internalParamAction(""), null);

// The marker is cleaned from the address bar, other parts stay.
assert.equal(
  cleanInternalParam("https://picturemyroom.com/studio?pmr_internal=1&style=modern#top"),
  "/studio?style=modern#top"
);
assert.equal(cleanInternalParam("https://picturemyroom.com/?pmr_internal=1"), "/");

// Full rule: mark link, saved flag and internal hosts exclude. The
// clear link removes the saved flag on the real site. A clear link
// never turns a preview host into real traffic.
assert.equal(isInternalTraffic({ hostname: "picturemyroom.com", storedFlag: null, search: "?pmr_internal=1" }), true);
assert.equal(isInternalTraffic({ hostname: "picturemyroom.com", storedFlag: "1", search: "" }), true);
assert.equal(isInternalTraffic({ hostname: "picturemyroom.com", storedFlag: "1", search: "?pmr_internal=0" }), false);
assert.equal(isInternalTraffic({ hostname: "picturemyroom.com", storedFlag: null, search: "" }), false);
assert.equal(isInternalTraffic({ hostname: "x.vercel.app", storedFlag: null, search: "?pmr_internal=0" }), true);
assert.equal(isInternalTraffic({ hostname: "localhost", storedFlag: null, search: "" }), true);

// The component applies the rules before any consent handling, stops
// Google Analytics for internal traffic, and hides the banner.
assert.ok(consent.includes("applyInternalTrafficRules()"), "internal rules are not applied");
assert.ok(
  consent.indexOf("applyInternalTrafficRules()") < consent.indexOf("applyChoice();"),
  "internal check must run before consent handling loads GA"
);
assert.ok(consent.includes('window.localStorage.setItem(INTERNAL_STORAGE_KEY, "1")'), "internal flag is not saved");
assert.ok(consent.includes("window.localStorage.removeItem(INTERNAL_STORAGE_KEY)"), "clear link does not remove the flag");
assert.ok(consent.includes("cleanInternalParam(window.location.href)"), "marker is not cleaned from the address bar");
assert.ok(consent.includes("if (!internalRef.current) setVisible(true)"), "footer can reopen the banner for internal traffic");
assert.ok(consent.includes("if (internalRef.current) return;"), "accept is not guarded for internal traffic");

// Signed in owner accounts are excluded through the server usage
// check. Owner emails never appear in client code.
assert.ok(consent.includes('fetch("/api/usage"'), "owner check does not use the server usage endpoint");
assert.ok(consent.includes("usage?.owner"), "owner flag is not read from the server response");
assert.ok(consent.includes("markInternal()"), "owner session does not mark the browser internal");
assert.ok(!consent.includes("@gmail.com"), "owner email leaked into client code");
assert.ok(consent.includes("onAuthStateChange"), "signing in as owner mid visit is not handled");

// Real visitor consent behaviour is unchanged.
assert.ok(consent.includes('choice === "accepted"'), "stored acceptance handling lost");
assert.ok(consent.includes('choice === "declined"'), "stored decline handling lost");
assert.equal(
  consent.split("googletagmanager.com/gtag/js").length - 1,
  1,
  "GA script URL must appear exactly once"
);

// No dash connectors in the new copy.
assert.ok(!consent.includes(" — ") && !consent.includes(" - "), "consent component has a dash connector");

console.log("internal-traffic.test.mjs: all checks passed");
