export default function Home() {
  return (
    <main>
      <section className="hero-shell">
        <div className="hero-copy">
          <span className="eyebrow">AI interior design</span>
          <h1>Your room, <em>beautifully redesigned</em> in seconds.</h1>
          <p>
            Upload one photo and get a polished redesign in your style — with real furniture
            matched to the picture and a budget that stays under control.
          </p>
          <div className="hero-actions">
            <a className="cta" href="/studio">Design my room — free</a>
            <a className="btn-secondary" href="#how">See how it works</a>
          </div>
          <div className="trust-row">
            <span>5 free designs daily</span>
            <span>No card required</span>
            <span>No watermark</span>
            <span>Monthly plans only</span>
          </div>
        </div>
        <div className="showcase" aria-hidden="true">
          <div className="room-card">
            <span className="room-label">Before → After preview</span>
            <div className="room-window" />
            <div className="room-sofa" />
            <div className="room-rug" />
          </div>
          <div className="price-chip"><strong>Budget protected</strong><span>Your selected budget is the ceiling.</span></div>
          <div className="mini-card"><strong>Exact item first</strong><p>Then clearly labelled alternatives if no exact match exists.</p></div>
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <h2>AI interior design that feels premium — and stays simple.</h2>
          <p>Professional results without a complicated process: one photo, one style, one clear next step.</p>
        </div>
        <div className="grid">
          <div className="card"><div className="icon">5</div><h3>Free to start</h3><p>5 designs a day. No card, no watermark, no forced ads.</p></div>
          <div className="card"><div className="icon">✓</div><h3>Honest product matching</h3><p>The exact item from your picture first — and when there isn't one, the closest alternatives, clearly labelled.</p></div>
          <div className="card"><div className="icon">$</div><h3>Your budget is the ceiling</h3><p>Pick a budget and the plan stays inside it. Always options — never "can't be done".</p></div>
          <div className="card"><div className="icon">♥</div><h3>Keep what you love</h3><p>Redesign around the furniture you already own.</p></div>
          <div className="card"><div className="icon">⚡</div><h3>Fast by design</h3><p>One quick design first, in seconds — not the long waits other apps are known for.</p></div>
          <div className="card"><div className="icon">★</div><h3>No subscription traps</h3><p>No weekly plans. Monthly only. Cancel anytime.</p></div>
        </div>
      </section>

      <section className="section" id="how">
        <div className="section-head"><h2>Four simple steps</h2><p>No design experience needed. PictureMyRoom keeps the flow clean and user-friendly.</p></div>
        <div className="steps">
          <div className="step"><b>01</b><p>Take a photo of your room.</p></div>
          <div className="step"><b>02</b><p>Pick a style. Set your budget.</p></div>
          <div className="step"><b>03</b><p>See your new room — before and after.</p></div>
          <div className="step"><b>04</b><p>Tap any item. See the price. Buy it if you like it.</p></div>
        </div>
      </section>
      <section className="section" id="example">
        <div className="section-head">
          <h2>How it works — in pictures</h2>
          <p>One example. Tap a number on the picture. See the product. See the price.</p>
        </div>
        <div className="flow">
          <div className="flow-room" aria-label="Example room with numbered items">
            <span className="flow-tag flow-before">Before</span>
            <span className="flow-tag flow-after">After</span>
            <div className="flow-window" />
            <div className="flow-sofa" />
            <div className="flow-lamp" />
            <div className="flow-rug" />
            <span className="hotspot" style={{ left: "46%", top: "58%" }}>1</span>
            <span className="hotspot" style={{ right: "12%", top: "34%" }}>2</span>
            <span className="hotspot" style={{ left: "48%", bottom: "7%" }}>3</span>
          </div>
          <div className="flow-items">
            <div className="flow-item"><span className="flow-num">1</span><div><strong>Sofa</strong><span>Wayfair</span></div><b>$499</b></div>
            <div className="flow-item"><span className="flow-num">2</span><div><strong>Floor lamp</strong><span>Amazon</span></div><b>$89</b></div>
            <div className="flow-item"><span className="flow-num">3</span><div><strong>Rug</strong><span>Walmart</span></div><b>$129</b></div>
            <div className="flow-total"><span>Total for the room</span><b>$717</b></div>
            <p className="flow-note">Budget was $1,000 — so $717 fits. These are example prices to show how it works. In your own design, every price is real.</p>
            <a className="cta" href="/studio">Try it free</a>
          </div>
        </div>
      </section>
      <p className="strip">Modern, professional, and made for real homes in Canada and the US.</p>
    </main>
  );
}
