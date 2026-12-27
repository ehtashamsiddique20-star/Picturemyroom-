"use client";
import { useEffect, useRef, useState } from "react";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

type AuthState = "unknown" | "signed-out" | "signed-in";

// Site header. At the top of the page it shows the logo mark with the
// full PictureMyRoom name. Once the visitor scrolls, the name tucks
// away and only the logo mark stays, so the bar stays compact and
// clean. Tapping the logo always goes back to the home page.
//
// The account link follows the real Supabase session. It starts in an
// unknown state with reserved space, so a signed in owner never sees a
// wrong "Sign in" flash while the session is being read. Magic link
// returns and sign outs update it through the auth state listener.
export default function Header() {
  const [scrolled, setScrolled] = useState(false);
  const [authState, setAuthState] = useState<AuthState>("unknown");
  const [owner, setOwner] = useState(false);
  const clientRef = useRef<SupabaseClient | null>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!url || !key) {
      setAuthState("signed-out");
      return;
    }
    const sb = createClient(url, key);
    clientRef.current = sb;
    let cancelled = false;

    async function applySession(session: { access_token?: string; user?: { email?: string } } | null) {
      if (cancelled) return;
      if (!session?.user) {
        setOwner(false);
        setAuthState("signed-out");
        return;
      }
      setAuthState("signed-in");
      // Owner is decided by the server from the verified account. The
      // header only uses it to choose the label, never to grant access.
      if (!session.access_token) return;
      try {
        const res = await fetch("/api/usage", {
          headers: { Authorization: `Bearer ${session.access_token}` },
        });
        const data = await res.json().catch(() => null);
        const usage = data?.usage || data;
        if (!cancelled) setOwner(Boolean(usage?.owner));
      } catch {
        if (!cancelled) setOwner(false);
      }
    }

    sb.auth.getSession().then(({ data }) => applySession(data.session));
    const { data: listener } = sb.auth.onAuthStateChange((_event, session) => {
      applySession(session);
    });
    return () => {
      cancelled = true;
      listener.subscription.unsubscribe();
    };
  }, []);

  async function signOut() {
    const sb = clientRef.current;
    if (sb) await sb.auth.signOut();
    setOwner(false);
    setAuthState("signed-out");
  }

  const headerClass = [
    "nav",
    scrolled ? "scrolled" : "",
    authState === "signed-in" ? "signed-in" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <header className={headerClass}>
      <a className="brand" href="/" aria-label="PictureMyRoom home">
        <svg className="brand-mark" viewBox="0 0 64 64" role="img" aria-label="PictureMyRoom logo">
          <rect x="3" y="3" width="58" height="58" rx="13" fill="#3b2314" />
          <path d="M18 46 V30 A14 14 0 0 1 46 30 V46" fill="none" stroke="#e8dcc8" strokeWidth="4" strokeLinecap="round" />
          <line x1="15" y1="49.5" x2="49" y2="49.5" stroke="#e8dcc8" strokeWidth="4" strokeLinecap="round" />
          <line x1="32" y1="19" x2="32" y2="27" stroke="#d98e4a" strokeWidth="3" strokeLinecap="round" />
          <circle cx="32" cy="30.5" r="3.4" fill="#d98e4a" />
        </svg>
        <span className="brand-name">Picture<span className="brand-grad">MyRoom</span></span>
      </a>
      <nav className="nav-links" aria-label="Main">
        <a href="/">Home</a>
        <a href="/studio">Studio</a>
        <a href="/styles">Styles</a>
        <a href="/guides">Guides</a>
        <a href="/#plans">Plans</a>
        {authState === "unknown" ? (
          <span className="nav-auth-placeholder" aria-hidden="true" />
        ) : authState === "signed-in" ? (
          <>
            <a className="nav-auth" href="/login">{owner ? "Owner" : "Account"}</a>
            <button type="button" className="nav-signout" onClick={signOut}>Sign out</button>
          </>
        ) : (
          <a className="nav-auth" href="/login">Sign in</a>
        )}
        <a className="nav-cta" href="/studio">Design free</a>
      </nav>
    </header>
  );
}
