// Analytics consent tests. No network, no Google Analytics hit, no spend.
// Run: node tests/analytics-consent.test.mjs
//
// Google Analytics must not load until the visitor accepts in the
// banner. These tests pin that behaviour in the source: the layout
// carries no Google tag, the consent component is the only loader,
// declining never loads it, accepting loads it once, the choice is
// remembered in local storage, and the privacy copy matches.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
const layout = read("../app/layout.tsx");
const consent = read("../app/AnalyticsConsent.tsx");
const consentCss = read("../app/AnalyticsConsent.module.css");
const privacy = read("../app/privacy/page.tsx");

// The layout must not load Google Analytics directly any more.
assert.ok(!layout.includes("googletagmanager"), "layout still loads the Google tag");
assert.ok(!layout.includes("gtag"), "layout still configures gtag");
assert.ok(!layout.includes("G-DZFBFBH8V0"), "layout still carries the GA id");
assert.ok(
  layout.includes('process.env.NODE_ENV === "production" && <AnalyticsConsent />'),
  "consent banner is not rendered in production"
);
assert.ok(layout.includes("<AnalyticsChoicesButton />"), "footer cookie choices button missing");

// The consent component owns the one GA loader for the right property.
assert.ok(consent.includes('const GA_ID = "G-DZFBFBH8V0"'), "wrong GA id");
assert.equal(
  consent.split("googletagmanager.com/gtag/js").length - 1,
  1,
  "GA script URL must appear exactly once"
);
assert.ok(consent.includes("anonymize_ip: true"), "IP anonymisation setting lost");

// The choice is remembered in local storage.
assert.ok(consent.includes("window.localStorage.getItem(STORAGE_KEY)"), "choice is not read back");
assert.ok(consent.includes("window.localStorage.setItem(STORAGE_KEY, choice)"), "choice is not saved");

// A stored acceptance loads GA on return visits. A stored decline
// stops it. No stored choice shows the banner instead of loading GA.
const effect = consent.slice(consent.indexOf("useEffect(() => {"), consent.indexOf("if (!visible)"));
assert.ok(effect.includes('choice === "accepted"'), "stored acceptance is not handled");
assert.ok(effect.includes("loadGoogleAnalyticsOnce()"), "stored acceptance does not load GA");
assert.ok(effect.includes('choice === "declined"'), "stored decline is not handled");
assert.ok(effect.includes("stopGoogleAnalytics()"), "stored decline does not stop GA");
assert.ok(effect.includes("setVisible(true)"), "banner does not show when no choice is stored");

// Accepting saves the choice and loads GA. Declining saves the choice,
// stops GA, and never loads it.
const accept = consent.slice(consent.indexOf("const accept"), consent.indexOf("const decline"));
assert.ok(accept.includes('saveChoice("accepted")'), "accept does not save the choice");
assert.ok(accept.includes("loadGoogleAnalyticsOnce()"), "accept does not load GA");
const decline = consent.slice(consent.indexOf("const decline"), consent.indexOf("return (", consent.indexOf("const decline")));
assert.ok(decline.includes('saveChoice("declined")'), "decline does not save the choice");
assert.ok(decline.includes("stopGoogleAnalytics()"), "decline does not stop GA");
assert.ok(!decline.includes("loadGoogleAnalyticsOnce"), "decline must never load GA");

// Loading is guarded so accepting more than once adds one script only,
// and declining after accepting blocks further hits.
assert.ok(
  consent.includes("document.getElementById(SCRIPT_ID)"),
  "GA script load is not guarded against repeats"
);
assert.ok(consent.includes("ga-disable-"), "decline does not set the GA disable flag");

// Banner copy is plain, offers both choices, and links to the policy.
for (const phrase of ["Accept analytics", "Decline", "only\n          loads if you accept", "Google Analytics stays off", 'href="/privacy"']) {
  assert.ok(consent.includes(phrase), `banner copy missing: ${phrase}`);
}

// Warm Earth styling lives in the module, not the shared stylesheet.
assert.ok(consentCss.includes("var(--clay"), "banner does not use Warm Earth clay");
assert.ok(consentCss.includes("var(--brown"), "banner does not use Warm Earth brown");

// Privacy copy matches the behaviour exactly.
const section9 = privacy.slice(
  privacy.indexOf("9. Cookies and analytics"),
  privacy.indexOf("10. Who we share")
);
for (const phrase of [
  "does not load until you choose",
  "Google Analytics stays off",
  "saved in your browser",
  "local storage",
  "not a cookie and it is not sent to Google",
  "Cookie choices",
  "banner controls Google Analytics only",
  "does not switch off",
  "Skimlinks",
  "stopped from sending further data",
]) {
  assert.ok(section9.includes(phrase), `privacy section 9 missing: ${phrase}`);
}
assert.ok(privacy.includes("Last updated December 30, 2026"), "privacy date not updated");

// No dash connectors in the new copy.
for (const [name, text] of [
  ["consent component", consent],
  ["consent styles", consentCss],
  ["privacy section 9", section9],
]) {
  assert.ok(!text.includes(" — ") && !text.includes(" - "), `${name} has a dash connector`);
}

console.log("analytics-consent.test.mjs: all checks passed");
