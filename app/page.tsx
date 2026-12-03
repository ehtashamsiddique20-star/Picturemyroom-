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
          <div className="card"><div className="icon">✓</div><h3>Honest product matching</h3><p>The exact item from your picture first — and when there isn’t one, the closest alternatives, clearly labelled.</p></div>
          <div className="card"><div className="icon">$</div><h3>Your budget is the ceiling</h3><p>Pick a budget and the plan stays inside it. Always options — never "can't be done".</p></div>
          <div className="card"><div className="icon">♥</div><h3>Keep what you love</h3><p>Redesign around the furniture you already own.</p></div>
          <div className="card"><div className="icon">⚡</div><h3>Fast by design</h3><p>One quick design first, in seconds — not the long waits other apps are known for.</p></div>
          <div className="card"><div className="icon">★</div><h3>No subscription traps</h3><p>No weekly plans. Monthly only. Cancel anytime.</p></div>
        </div>
      </section>

      <section className="section" id="how">
        <div className="section-head"><h2>Four simple steps</h2><p>No design experience needed. PictureMyRoom keeps the flow clean and user-friendly.</p></div>
        <div className="steps">
          <div className="step"><b>01</b><p>Upload or take a photo of your room.</p></div>
          <div className="step"><b>02</b><p>Choose a style and set your total budget.</p></div>
          <div className="step"><b>03</b><p>Get the redesign with before-and-after view.</p></div>
          <div className="step"><b>04</b><p>Shop the look: tap any item to buy the exact piece — or a close match — from retailers like Amazon, Wayfair and Walmart, plus second-hand finds.</p></div>
        </div>
      </section>
      <p className="strip">Modern, professional, and made for real homes in Canada and the US.</p>
    </main>
  );
}
