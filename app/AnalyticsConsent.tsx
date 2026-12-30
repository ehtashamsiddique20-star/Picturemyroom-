"use client";

import { useEffect, useState } from "react";
import styles from "./AnalyticsConsent.module.css";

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

  useEffect(() => {
    const choice = readChoice();
    if (choice === "accepted") {
      loadGoogleAnalyticsOnce();
    } else if (choice === "declined") {
      stopGoogleAnalytics();
    } else {
      setVisible(true);
    }
    const reopen = () => setVisible(true);
    window.addEventListener(OPEN_EVENT, reopen);
    return () => window.removeEventListener(OPEN_EVENT, reopen);
  }, []);

  if (!visible) return null;

  const accept = () => {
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
