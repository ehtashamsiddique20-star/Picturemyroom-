"use client";
import { useState } from "react";

// Plans section for the home page. Shows the Free plan and the two
// paid plans, Gold and Premium, with a monthly and yearly switch.
// Paid plans are shown as coming soon until payments are connected.
export default function Plans() {
  const [yearly, setYearly] = useState(false);
  const goldPrice = yearly ? "$249" : "$25";
  const goldPer = yearly ? "per year" : "per month";
  const goldNote = yearly ? "About $20.75 a month" : "Or $249 a year, about two months free";
  const premPrice = yearly ? "$449" : "$45";
  const premPer = yearly ? "per year" : "per month";
  const premNote = yearly ? "About $37.42 a month" : "Or $449 a year, about two months free";

  const toggleWrap: React.CSSProperties = { display: "inline-flex", gap: 6, background: "#fff", border: "1px solid var(--line)", borderRadius: 999, padding: 5, boxShadow: "0 10px 24px rgba(11,16,32,.07)" };
  const toggleBtn = (active: boolean): React.CSSProperties => ({ border: "none", cursor: "pointer", borderRadius: 999, padding: "10px 22px", fontSize: 15, fontWeight: 800, background: active ? "var(--ink)" : "transparent", color: active ? "#fff" : "var(--ink)" });
  const priceStyle: React.CSSProperties = { fontSize: 42, fontWeight: 900, letterSpacing: "-.03em", lineHeight: 1 };
  const perStyle: React.CSSProperties = { color: "var(--muted)", fontSize: 15, fontWeight: 700 };
  const noteStyle: React.CSSProperties = { color: "var(--muted)", fontSize: 13.5, marginTop: 6 };
  const listStyle: React.CSSProperties = { listStyle: "none", padding: 0, margin: "16px 0 20px", lineHeight: 2.05, fontSize: 15, color: "var(--ink)" };
  const badgeStyle: React.CSSProperties = { display: "inline-block", fontSize: 12, fontWeight: 900, letterSpacing: ".06em", textTransform: "uppercase", color: "#fff", background: "linear-gradient(135deg,var(--coral),var(--amber))", borderRadius: 999, padding: "5px 12px", marginBottom: 12 };
  const soonStyle: React.CSSProperties = { display: "inline-flex", alignItems: "center", justifyContent: "center", background: "#fff", color: "var(--muted)", padding: "15px 24px", borderRadius: 999, fontSize: 16, fontWeight: 800, border: "1px solid var(--line)", width: "100%" };
  const ctaFull: React.CSSProperties = { width: "100%" };

  return (
    <section className="section" id="plans">
      <div className="section-head">
        <h2>Simple plans, honest prices</h2>
        <p>Start free. Upgrade only when you need more designs. Paid plans open soon, and the prices below are the real prices.</p>
      </div>
      <div style={{ textAlign: "center", margin: "4px 0 22px" }}>
        <div style={toggleWrap} role="group" aria-label="Billing period">
          <button type="button" style={toggleBtn(!yearly)} onClick={() => setYearly(false)} aria-pressed={!yearly}>Monthly</button>
          <button type="button" style={toggleBtn(yearly)} onClick={() => setYearly(true)} aria-pressed={yearly}>Yearly</button>
        </div>
        <p style={{ color: "var(--muted)", fontSize: 13.5, marginTop: 10 }}>Yearly billing gives you about two months free.</p>
      </div>
      <div className="grid">
        <div className="card">
          <h3>Free</h3>
          <div><span style={priceStyle}>$0</span> <span style={perStyle}>forever</span></div>
          <p style={noteStyle}>For trying your first rooms</p>
          <ul style={listStyle}>
            <li>✓ 5 designs every week</li>
            <li>✓ Real product matching included</li>
            <li>✓ Keep your own furniture</li>
            <li>✓ No watermark</li>
            <li>✓ No card needed</li>
          </ul>
          <a className="cta" style={ctaFull} href="/studio">Start free</a>
        </div>
        <div className="card" style={{ border: "2px solid var(--coral)" }}>
          <span style={badgeStyle}>Most popular</span>
          <h3>Gold</h3>
          <div><span style={priceStyle}>{goldPrice}</span> <span style={perStyle}>{goldPer}</span></div>
          <p style={noteStyle}>{goldNote}</p>
          <ul style={listStyle}>
            <li>✓ 100 designs a month</li>
            <li>✓ Faster results</li>
            <li>✓ Save your projects</li>
            <li>✓ Everything in Free</li>
          </ul>
          <span style={soonStyle}>Coming soon</span>
        </div>
        <div className="card">
          <span style={{ ...badgeStyle, background: "linear-gradient(135deg,var(--violet),var(--pink))" }}>Unlimited</span>
          <h3>Premium</h3>
          <div><span style={priceStyle}>{premPrice}</span> <span style={perStyle}>{premPer}</span></div>
          <p style={noteStyle}>{premNote}</p>
          <ul style={listStyle}>
            <li>✓ Unlimited designs</li>
            <li>✓ Fastest results</li>
            <li>✓ New features first</li>
            <li>✓ Everything in Gold</li>
          </ul>
          <span style={soonStyle}>Coming soon</span>
        </div>
      </div>
      <p style={{ textAlign: "center", color: "var(--muted)", fontSize: 13.5, marginTop: 18 }}>Prices in US dollars. No weekly plans. No trial traps. Cancel anytime.</p>
    </section>
  );
}
