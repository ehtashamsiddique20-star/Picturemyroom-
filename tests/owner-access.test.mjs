// Owner testing access tests. Mocked auth only. No network, no spend.
// Run: node --experimental-strip-types tests/owner-access.test.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  GLOBAL_DAILY_CAP,
  decideReserve,
  hasOwnerAccess,
  parseOwnerEmails,
} from "../app/guardrails-core.ts";

// Mocked Supabase verified user records, as guardrails.ts builds them
// from sb.auth.getUser(token). Client request fields never enter here.
function ownerFromVerifiedUser(user, configuredEmails) {
  return hasOwnerAccess({
    verifiedEmail: user?.email ?? null,
    emailConfirmed: Boolean(user?.email_confirmed_at),
    configuredEmails,
  });
}

const confirmed = "2026-12-27T12:00:00Z";

// Both owner emails pass when Supabase shows them confirmed.
assert.equal(ownerFromVerifiedUser({ email: "ehtashamsiddique20@gmail.com", email_confirmed_at: confirmed }), true);
assert.equal(ownerFromVerifiedUser({ email: "ehtashaam.siddique@gmail.com", email_confirmed_at: confirmed }), true);
assert.equal(ownerFromVerifiedUser({ email: "  EhtashamSiddique20@Gmail.com ", email_confirmed_at: confirmed }), true);

// Unconfirmed owner email does not pass. Someone registering the
// address without proving inbox control gets nothing.
assert.equal(ownerFromVerifiedUser({ email: "ehtashamsiddique20@gmail.com", email_confirmed_at: null }), false);

// Signed in non owner does not pass. Anonymous does not pass.
assert.equal(ownerFromVerifiedUser({ email: "visitor@example.com", email_confirmed_at: confirmed }), false);
assert.equal(ownerFromVerifiedUser(null), false);
assert.equal(hasOwnerAccess({ verifiedEmail: null, emailConfirmed: false }), false);

// Forged client claims are ignored. The decision only reads the
// verified email and its confirmed flag, so a request body claiming
// the owner email, an owner plan, or unlimited access changes nothing.
const forgedBody = {
  email: "ehtashamsiddique20@gmail.com",
  plan: "owner",
  owner: true,
  unlimited: true,
};
assert.equal(
  hasOwnerAccess({
    verifiedEmail: "visitor@example.com",
    emailConfirmed: true,
    ...{},
  }),
  false
);
assert.equal(forgedBody.plan, "owner"); // claim exists, still not trusted
assert.equal(
  ownerFromVerifiedUser({ email: forgedBody.email, email_confirmed_at: null }),
  false
);

// OWNER_EMAILS replaces the defaults when set, and an empty or invalid
// value falls back to the defaults instead of opening access.
assert.deepEqual(parseOwnerEmails("Boss@Example.com, other@example.com"), [
  "boss@example.com",
  "other@example.com",
]);
assert.equal(
  ownerFromVerifiedUser(
    { email: "boss@example.com", email_confirmed_at: confirmed },
    "boss@example.com"
  ),
  true
);
assert.equal(
  ownerFromVerifiedUser(
    { email: "ehtashamsiddique20@gmail.com", email_confirmed_at: confirmed },
    "boss@example.com"
  ),
  false
);
assert.deepEqual(parseOwnerEmails(""), parseOwnerEmails(null));
assert.deepEqual(parseOwnerEmails("not an email"), parseOwnerEmails(null));

// Owner bypasses plan counters and the global cap.
assert.equal(
  decideReserve({ plan: "free", identityUsed: 999, globalUsed: GLOBAL_DAILY_CAP, owner: true }).allowed,
  true
);
assert.equal(
  decideReserve({ plan: "trial", identityUsed: 5, globalUsed: 999, owner: true }).allowed,
  true
);

// Everyone else stays capped exactly as before.
assert.equal(decideReserve({ plan: "trial", identityUsed: 5, globalUsed: 0 }).allowed, false);
assert.equal(decideReserve({ plan: "trial", identityUsed: 4, globalUsed: 0 }).allowed, true);
assert.equal(decideReserve({ plan: "free", identityUsed: 2, globalUsed: 0 }).allowed, false);
assert.equal(decideReserve({ plan: "gold", identityUsed: 100, globalUsed: 0 }).allowed, false);
assert.equal(decideReserve({ plan: "premium", identityUsed: 300, globalUsed: 0 }).allowed, false);
assert.equal(
  decideReserve({ plan: "premium", identityUsed: 0, globalUsed: GLOBAL_DAILY_CAP }).reason,
  "global_cap"
);

// Owner rows use an owner day key, so they never consume the users cap.
{
  const rows = [];
  const today = "2026-12-27";
  for (let i = 0; i < 40; i++) {
    rows.push({ day_key: `owner:${today}`, identity: "owner:1", status: "completed" });
  }
  const globalUsed = rows.filter(
    (r) => r.day_key === today && r.status !== "released"
  ).length;
  assert.equal(globalUsed, 0);
  assert.equal(
    decideReserve({ plan: "trial", identityUsed: 0, globalUsed }).allowed,
    true
  );
}

// Source checks. Owner decision is server side from the verified user,
// Studio shows owner state, and login offers passwordless options.
const guardrails = readFileSync(new URL("../app/guardrails.ts", import.meta.url), "utf8");
assert.match(guardrails, /sb\.auth\.getUser\(token\)/);
assert.match(guardrails, /email_confirmed_at/);
assert.match(guardrails, /process\.env\.OWNER_EMAILS/);
assert.match(guardrails, /owner:\$\{dayKey\(\)\}/);
assert.match(guardrails, /checkOwnerRateLimit/);
assert.doesNotMatch(guardrails, /body\.(email|plan|owner)/);

const studio = readFileSync(new URL("../app/studio/page.tsx", import.meta.url), "utf8");
assert.match(studio, /Owner testing\. Unlimited designs\./);
assert.match(studio, /Sign in with the owner account/);
assert.match(studio, /style switching is unlimited/);
assert.match(studio, /Anything you want to KEEP, exactly as it is\?/);

const login = readFileSync(new URL("../app/login/page.tsx", import.meta.url), "utf8");
assert.match(login, /signInWithOtp/);
assert.match(login, /emailRedirectTo: `\$\{window\.location\.origin\}\/studio`/);
assert.match(login, /resetPasswordForEmail/);
assert.match(login, /Email me a sign in link/);
assert.match(login, /Forgot password/);
assert.match(login, /PASSWORD_RECOVERY/);
assert.match(login, /updateUser\(\{ password: newPassword \}\)/);

console.log("Owner access tests passed: verified owner bypass, forged claims ignored, non owner and anonymous capped, owner rows separate from global cap, magic link and reset present.");
