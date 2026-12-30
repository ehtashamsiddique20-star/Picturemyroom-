"use client";

import { useEffect, useRef, useState } from "react";
import { createClient } from "@supabase/supabase-js";
import styles from "./AnalyticsConsent.module.css";
import {
  INTERNAL_STORAGE_KEY,
  cleanInternalParam,
  internalParamAction,
  isInternalTraffic,
} from "./internal-traffic";

// Google Analytics consent gate.
//
// Google Analytics must not load until the visitor accepts. This
// component is the only place that loads it. The choice is remembered
// in local storage on this device. Declining keeps Google Analytics
// off. Accepting loads it once. The footer button reopens the banner
// so the choice can be changed at any time.
//
// The layout only renders this component in production, matching how
// Google Analytics was loaded before the gate was added. Development
// visits therefore send no analytics data and see no banner.
//
// Internal traffic is excluded completely. Local hosts, Vercel
// preview hosts, browsers marked with the internal link, and signed
// in owner accounts never load Google Analytics and never see the
// banner. Owner status comes from the server usage check, which
// already verifies the signed in account, so no owner email is
// written into this client component.

const GA_ID = "G-DZFBFBH8V0";
const STORAGE_KEY = "pmr.analyticsConsent.v1";
const OPEN_EVENT = "pmr:open-analytics-choices";
const SCRIPT_ID = "pmr-google-analytics";

type ConsentChoice = "accepted" | "declined";

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
    [key: `ga-disable-${string}`]: boolean | undefined;
  }
}

function readChoice(): ConsentChoice | null {
  try {
    const value = window.localStorage.getItem(STORAGE_KEY);
    return value === "accepted" || value === "declined" ? value : null;
  } catch {
    return null;
  }
}

function saveChoice(choice: ConsentChoice) {
  try {
    window.localStorage.setItem(STORAGE_KEY, choice);
  } catch {
    // Storage can be unavailable in some private browsing modes. The
    // choice still applies for this page view through component state.
  }
}

function readInternalFlag(): string | null {
  try {
    return window.localStorage.getItem(INTERNAL_STORAGE_KEY);
  } catch {
    return null;
  }
}

function saveInternalFlag() {
  try {
    window.localStorage.setItem(INTERNAL_STORAGE_KEY, "1");
  } catch {
    // The current page is still excluded through component state.
  }
}

function clearInternalFlag() {
  try {
    window.localStorage.removeItem(INTERNAL_STORAGE_KEY);
  } catch {
    // Nothing else to clear when storage is unavailable.
  }
}

// Applies the internal link rules for this page view. Returns true
// when this browser must be excluded from Google Analytics.
function applyInternalTrafficRules(): boolean {
  const action = internalParamAction(window.location.search);
  if (action === "mark") saveInternalFlag();
  if (action === "clear") clearInternalFlag();
  const internal = isInternalTraffic({
    hostname: window.location.hostname,
    storedFlag: readInternalFlag(),
    search: window.location.search,
  });
  if (action) {
    // Keep the address bar clean so the marker is not shared onward.
    window.history.replaceState(
      window.history.state,
      "",
      cleanInternalParam(window.location.href)
    );
  }
  return internal;
}

async function sessionIsOwner(
  session: { access_token?: string; user?: unknown } | null
): Promise<boolean> {
  if (!session?.user || !session.access_token) return false;
  try {
    const res = await fetch("/api/usage", {
      headers: { Authorization: `Bearer ${session.access_token}` },
    });
    if (!res.ok) return false;
    const data = await res.json().catch(() => null);
    const usage = data?.usage || data;
    return Boolean(usage?.owner);
  } catch {
    return false;
  }
}

function loadGoogleAnalyticsOnce() {
  window[`ga-disable-${GA_ID}`] = false;
  if (document.getElementById(SCRIPT_ID)) {
    // The script is already on the page, for example after a visitor
    // accepted, then declined, then accepted again. It must not be
    // added a second time. Sending the config again after consent is
    // restored lets Google Analytics resume from this page.
    window.gtag?.("config", GA_ID, { anonymize_ip: true });
    return;
  }
  window.dataLayer = window.dataLayer || [];
  window.gtag = function gtag() {
    // Same queue shape as the standard Google tag snippet.
    window.dataLayer?.push(arguments);
  };
  window.gtag("js", new Date());
  window.gtag("config", GA_ID, { anonymize_ip: true });
  const script = document.createElement("script");
  script.id = SCRIPT_ID;
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${GA_ID}`;
  document.head.appendChild(script);
}

function stopGoogleAnalytics() {
  // This flag tells Google Analytics to send no further data from
  // this browser, including when the script was loaded earlier in the
  // same visit before the visitor changed their mind.
  window[`ga-disable-${GA_ID}`] = true;
  // Best effort removal of the Google Analytics cookies on this site.
  // Cookies set for other domains cannot be reached from here.
  const host = window.location.hostname;
  for (const part of document.cookie.split(";")) {
    const name = part.split("=")[0]?.trim();
    if (!name || !name.startsWith("_ga")) continue;
    for (const domain of ["", `; domain=${host}`, `; domain=.${host}`]) {
      document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/${domain}`;
    }
  }
}

export function AnalyticsChoicesButton() {
  return (
    <button
      type="button"
      className={styles.footerButton}
      onClick={() => window.dispatchEvent(new Event(OPEN_EVENT))}
    >
      Cookie choices
    </button>
  );
}

export default function AnalyticsConsent() {
  const [visible, setVisible] = useState(false);
  const internalRef = useRef(false);

  useEffect(() => {
    let cancelled = false;
    let unsubscribe: (() => void) | undefined;

    const markInternal = () => {
      internalRef.current = true;
      saveInternalFlag();
      setVisible(false);
      stopGoogleAnalytics();
    };

    const reopen = () => {
      // Internal browsers never see the banner, even from the footer.
      if (!internalRef.current) setVisible(true);
    };
    window.addEventListener(OPEN_EVENT, reopen);

    if (applyInternalTrafficRules()) {
      internalRef.current = true;
      stopGoogleAnalytics();
      return () => window.removeEventListener(OPEN_EVENT, reopen);
    }

    const applyChoice = () => {
      if (cancelled || internalRef.current) return;
      const choice = readChoice();
      if (choice === "accepted") {
        loadGoogleAnalyticsOnce();
      } else if (choice === "declined") {
        stopGoogleAnalytics();
      } else {
        setVisible(true);
      }
    };

    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!url || !key) {
      applyChoice();
      return () => window.removeEventListener(OPEN_EVENT, reopen);
    }

    // Wait for the signed in check before loading Google Analytics
    // or showing the banner, so an owner page view is never counted
    // and the owner never sees the banner. Real visitors keep the
    // same consent behaviour, just after this quick session read.
    const sb = createClient(url, key);
    const checkSession = async (
      session: { access_token?: string; user?: unknown } | null,
      applyConsentAfter: boolean
    ) => {
      const owner = await sessionIsOwner(session);
      if (cancelled) return;
      if (owner) {
        markInternal();
      } else if (applyConsentAfter) {
        applyChoice();
      }
    };

    sb.auth
      .getSession()
      .then(({ data }) => checkSession(data.session, true))
      .catch(() => applyChoice());
    const { data: listener } = sb.auth.onAuthStateChange((_event, session) => {
      // Signing in as owner during a visit stops analytics at once.
      void checkSession(session, false);
    });
    unsubscribe = () => listener.subscription.unsubscribe();

    return () => {
      cancelled = true;
      unsubscribe?.();
      window.removeEventListener(OPEN_EVENT, reopen);
    };
  }, []);

  if (!visible) return null;

  const accept = () => {
    if (internalRef.current) return;
    saveChoice("accepted");
    setVisible(false);
    loadGoogleAnalyticsOnce();
  };

  const decline = () => {
    saveChoice("declined");
    setVisible(false);
    stopGoogleAnalytics();
  };

  return (
    <section className={styles.banner} role="region" aria-label="Analytics cookie choices">
      <div className={styles.text}>
        <strong className={styles.title}>Your privacy, your choice</strong>
        <p className={styles.body}>
          We use Google Analytics to count visits and see which pages help people most. It only
          loads if you accept. If you decline, Google Analytics stays off and you can still use
          PictureMyRoom as normal. <a href="/privacy">Read our Privacy Policy</a>.
        </p>
      </div>
      <div className={styles.actions}>
        <button type="button" className={styles.accept} onClick={accept}>
          Accept analytics
        </button>
        <button type="button" className={styles.decline} onClick={decline}>
          Decline
        </button>
      </div>
    </section>
  );
}
