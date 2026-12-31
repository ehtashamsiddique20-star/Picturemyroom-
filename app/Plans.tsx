"use client";
import { useEffect, useState } from "react";
import { createClient } from "@supabase/supabase-js";

// Plans section. Trial and free account first, then Gold and Premium
// with fixed monthly design allowances. The monthly and yearly switch
// changes both the price and the Stripe checkout link.
const LINKS = {
  goldMonthly: "https://buy.stripe.com/5kQ8wQ5Im7LY9fK2wU9AA00",
  goldYearly: "https://buy.stripe.com/7sYcN62wa5DQdw0c7u9AA01",
  premiumMonthly: "https://buy.stripe.com/8x2aEY7Qu9U677C4F29AA02",
  premiumYearly: "https://buy.stripe.com/3cIbJ27Qu7LYdw0b3q9AA03",
};

export default function Plans() {
  const [yearly, setYearly] = useState(false);
  const [account, setAccount] = useState<{ id: string; email: string } | null>(null);

  useEffect(() => {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!url || !key) return;
    createClient(url, key).auth.getSession().then(({ data }) => {
      if (data.session?.user?.id && data.session.user.email) {
        setAccount({ id: data.session.user.id, email: data.session.user.email });
      }
    });
  }, []);

  // Checkout carries the signed in account identity, so the Stripe webhook
  // grants Gold or Premium designs to the right account. Visitors sign in
  // first, which also gives them the free account allowance.
  function checkout(base: string): string {
    if (!account) return "/login";
    const params = new URLSearchParams({
      client_reference_id: account.id,
      prefilled_email: account.email,
    });
    return `${base}?${params.toString()}`;
  }
  return (
    <section className="section" id="plans">
      <div className="section-head">
        <div>
          <span className="kicker">Plans</span>
          <h2>Simple plans, honest prices</h2>
        </div>
        <p>Start with 2 free designs and no account. Upgrade only when you need more rooms and saved projects.</p>
      </div>
      <div style={{ textAlign: "center", margin: "4px 0 26px" }}>
        <div className="billing-toggle" role="group" aria-label="Billing period">
          <button type="button" className={!yearly ? "on" : ""} onClick={() => setYearly(false)} aria-pressed={!yearly}>Monthly</button>
          <button type="button" className={yearly ? "on" : ""} onClick={() => setYearly(true)} aria-pressed={yearly}>Yearly</button>
        </div>
        <p style={{ color: "var(--muted)", fontSize: 14, marginTop: 12 }}>
          Yearly billing gives you about two months free. Your design allowance resets every month.
        </p>
      </div>
      <div className="plans-grid">
        <div className="plan-card">
          <span className="plan-badge">Start here</span>
          <h3>Free</h3>
          <div><span className="plan-price">$0</span> <span className="plan-per">forever</span></div>
          <p className="plan-note">For trying your first rooms</p>
          <ul>
            <li>✓ 2 free trial designs, no account</li>
            <li>✓ Then 1 design a week with a free account</li>
            <li>✓ Real product matching included</li>
            <li>✓ Keep your own furniture</li>
            <li>✓ No watermark and no card needed</li>
          </ul>
          <a className="btn-secondary" href="/studio">Start free</a>
        </div>
        <div className="plan-card featured">
          <span className="plan-badge">Most popular</span>
          <h3>Gold</h3>
          <div>
            <span className="plan-price">{yearly ? "$249" : "$25"}</span>{" "}
            <span className="plan-per">{yearly ? "per year" : "per month"}</span>
          </div>
          <p className="plan-note">{yearly ? "About $20.75 a month" : "Or $249 a year, about two months free"}</p>
          <ul>
            <li>✓ 100 designs a month</li>
            <li>✓ Save your projects on your device</li>
            <li>✓ Download your design picture</li>
            <li>✓ Download your shopping list with store links</li>
            <li>✓ Everything in Free</li>
          </ul>
          <a className="cta" href={checkout(yearly ? LINKS.goldYearly : LINKS.goldMonthly)}>Choose Gold</a>
        </div>
        <div className="plan-card dark">
          <span className="plan-badge">For professionals</span>
          <h3>Premium</h3>
          <div>
            <span className="plan-price">{yearly ? "$449" : "$45"}</span>{" "}
            <span className="plan-per">{yearly ? "per year" : "per month"}</span>
          </div>
          <p className="plan-note">{yearly ? "About $37.42 a month" : "Or $449 a year, about two months free"}</p>
          <ul>
            <li>✓ 200 designs a month</li>
            <li>✓ Lowest cost per design, about 23 cents each on monthly billing</li>
            <li>✓ Commercial use for your business</li>
            <li>✓ Everything in Gold</li>
          </ul>
          <a className="cta" href={checkout(yearly ? LINKS.premiumYearly : LINKS.premiumMonthly)}>Choose Premium</a>
        </div>
      </div>
      <p style={{ textAlign: "center", color: "var(--muted)", fontSize: 14, marginTop: 22, lineHeight: 1.65 }}>
        Secure checkout by Stripe. Prices in Canadian dollars at checkout. Sign in first with the email you want your plan added to. Saving and downloads are included with Gold and Premium and are open to every signed in account right now while paid plan activation is being finished. Saved projects stay on the device you saved them on and do not sync to other devices yet. No weekly plans. No trial traps. Cancel anytime.
      </p>
    </section>
  );
}
