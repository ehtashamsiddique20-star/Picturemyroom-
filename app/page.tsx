export default function Home() {
  return (
    <main>
      <section className="hero">
        <h1>See your room, redesigned.</h1>
        <p>
          Upload a photo of your room and get a redesign in your style — with real
          furniture that matches what's actually in the picture, inside your budget.
        </p>
        <a className="cta" href="/studio">Design my room — free</a>
      </section>
      <section className="grid">
        <div className="card">
          <h3>Free to start</h3>
          <p>5 designs a day. No card, no watermark, no forced ads.</p>
        </div>
        <div className="card">
          <h3>Real products, honestly matched</h3>
          <p>The exact item from your picture first — and when there isn't one, the closest alternatives, clearly labelled.</p>
        </div>
        <div className="card">
          <h3>Your budget is the ceiling</h3>
          <p>Pick a budget and the plan stays inside it. Always options — never "can't be done".</p>
        </div>
        <div className="card">
          <h3>Keep what you love</h3>
          <p>Redesign around the furniture you already own.</p>
        </div>
        <div className="card">
          <h3>Fast by design</h3>
          <p>One quick design first, in seconds — not the 15-minute waits other apps are known for.</p>
        </div>
        <div className="card">
          <h3>No subscription traps</h3>
          <p>No weekly plans. Monthly only. Cancel anytime.</p>
        </div>
      </section>
      <p className="strip">How it works: upload a photo → pick a style → get your redesign. That's it.</p>
    </main>
  );
}
