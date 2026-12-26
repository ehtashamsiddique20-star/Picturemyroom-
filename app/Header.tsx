"use client";
import { useEffect, useState } from "react";

// Site header. At the top of the page it shows the logo mark with the
// full PictureMyRoom name. Once the visitor scrolls, the name tucks
// away and only the logo mark stays, so the bar stays compact and
// clean. Tapping the logo always goes back to the home page.
export default function Header() {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  return (
    <header className={scrolled ? "nav scrolled" : "nav"}>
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
        <a href="/login">Sign in</a>
        <a className="nav-cta" href="/studio">Design free</a>
      </nav>
    </header>
  );
}
