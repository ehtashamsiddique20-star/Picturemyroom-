import Plans from "./Plans";
import BeforeAfter from "./BeforeAfter";

const HERO_IMG =
  "https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?w=1200&q=80&auto=format&fit=crop";
const EXAMPLE_IMG =
  "https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?w=1400&q=80&auto=format&fit=crop";

const STYLES = [
  { name: "Warm Minimalist", note: "Soft neutrals, calm and uncluttered", img: "https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=800&q=80&auto=format&fit=crop" },
  { name: "South Asian", note: "Rich colour, pattern and warmth", img: "https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?w=800&q=80&auto=format&fit=crop" },
  { name: "Scandinavian", note: "Light wood and airy space", img: "https://images.unsplash.com/photo-1598928506311-c55ded91a20c?w=800&q=80&auto=format&fit=crop" },
  { name: "Luxury", note: "Elegant finishes, hotel feeling", img: "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?w=800&q=80&auto=format&fit=crop" },
  { name: "Modern Minimalist", note: "Clean lines, nothing extra", img: "https://images.unsplash.com/photo-1600566753086-00f18fb6b3ea?w=800&q=80&auto=format&fit=crop" },
  { name: "Traditional", note: "Classic comfort that lasts", img: "https://images.unsplash.com/photo-1567016432779-094069958ea5?w=800&q=80&auto=format&fit=crop" },
];

const FAQS = [
  {
    q: "How many designs do I get for free?",
    a: "Your first 5 designs are free and you do not need an account. After that, a free account gives you 2 designs every week. Gold gives you 100 designs a month and Premium gives you 300 designs a month.",
  },
  {
    q: "Will the furniture in my design be real?",
    a: "Yes. Designs are built around real products from real retailers. Tap a numbered item and the closest match comes first, with similar alternatives clearly labelled after it. Every price and Buy link in your own design is real.",
  },
  {
    q: "Can I keep furniture I already own?",
    a: "Yes. Tell us what to keep and the redesign works around it. Your room stays your room, with the same walls, windows and layout.",
  },
  {
    q: "What if my budget is small?",
    a: "Your selected budget is the ceiling for the whole room plan. We always present options that fit, including clearly labelled second hand finds when that helps you stay inside your budget.",
  },
  {
    q: "How do payments work?",
    a: "Paid plans are monthly or yearly, never weekly. Checkout is secure through Stripe and you can cancel anytime. There are no trial traps and no surprise charges.",
  },
];

export default function Home() {
  return (
    <main>
      <section className="hero-shell">
        <div className="hero-copy">
          <span className="eyebrow">AI interior design</span>
          <h1>Your room, <em>beautifully redesigned</em> in seconds.</h1>
          <p>
            Upload one photo and see your own room redesigned in your style, with real
            furniture matched to the picture and a budget that stays under control.
          </p>
          <div className="hero-actions">
            <a className="cta" href="/studio">Design my room free</a>
            <a className="btn-secondary" href="#how">See how it works</a>
          </div>
          <div className="trust-row">
            <span>5 free designs, no account</span>
            <span>No card required</span>
            <span>No watermark</span>
            <span>Canada and US</span>
          </div>
        </div>
        <div className="showcase">
          <div className="photo-card">
            <div className="photo-inner">
              <BeforeAfter src={HERO_IMG} alt="A living room redesigned by PictureMyRoom" />
            </div>
          </div>
          <div className="before-card" aria-hidden="true">
            <img src={HERO_IMG} alt="" />
            <span>Your photo</span>
          </div>
          <div className="price-chip">
            <strong>Room total $717</strong>
            <span>Inside a $1,000 budget. Example prices.</span>
            <div className="budget-meter" style={{ marginTop: 10 }}><i style={{ width: "72%" }} /></div>
          </div>
          <div className="mini-card">
            <strong>Exact item first</strong>
            <p>Tap a number on your design. The closest real product comes first, then labelled alternatives.</p>
          </div>
        </div>
      </section>

      <div className="trust-strip">
        <p>Shop real pieces from retailers you know</p>
        <div className="retailers">
          <span>Wayfair</span><span>Amazon</span><span>IKEA</span><span>Walmart</span>
          <span>Structube</span><span>Article</span><span>Home Depot</span>
        </div>
      </div>

      <section className="section">
        <div className="section-head">
          <div>
            <span className="kicker">Why PictureMyRoom</span>
            <h2>Premium results, simple process</h2>
          </div>
          <p>One photo, one style, one clear next step. No design experience needed and no long waits.</p>
        </div>
        <div className="grid">
          <div className="card"><div className="icon">5</div><h3>Free to start</h3><p>5 free trial designs with no account, then 2 designs a week with a free account. No card and no watermark.</p></div>
          <div className="card"><div className="icon">✓</div><h3>Honest product matching</h3><p>The closest real item from your picture comes first. When there is no exact match, alternatives are clearly labelled.</p></div>
          <div className="card"><div className="icon">$</div><h3>Your budget is the ceiling</h3><p>Pick a budget and the room plan stays inside it. There are always options that fit.</p></div>
          <div className="card"><div className="icon">♥</div><h3>Keep what you love</h3><p>Redesign around the furniture you already own, inside your real room.</p></div>
          <div className="card"><div className="icon">⚡</div><h3>Fast by design</h3><p>Your first design arrives in seconds, without the long waits other apps are known for.</p></div>
          <div className="card"><div className="icon">★</div><h3>No subscription traps</h3><p>Monthly or yearly plans with fixed design numbers. Secure Stripe checkout. Cancel anytime.</p></div>
        </div>
      </section>

      <section className="section" id="how">
        <div className="section-head">
          <div>
            <span className="kicker">How it works</span>
            <h2>Four simple steps</h2>
          </div>
          <p>PictureMyRoom keeps the flow clean, so anyone can follow it on a phone.</p>
        </div>
        <div className="steps">
          <div className="step"><b>01</b><p>Take a photo of your room.</p></div>
          <div className="step"><b>02</b><p>Pick a style and set your budget.</p></div>
          <div className="step"><b>03</b><p>See your new room, before and after.</p></div>
          <div className="step"><b>04</b><p>Tap any item, see the price, buy it if you like it.</p></div>
        </div>
      </section>

      <section className="section" id="styles">
        <div className="section-head">
          <div>
            <span className="kicker">Styles</span>
            <h2>A look for every home</h2>
          </div>
          <p>Nine styles in the Studio, from Warm Minimalist to South Asian. Tap a style to start designing.</p>
        </div>
        <div className="styles-grid">
          {STYLES.map((s) => (
            <a className="style-card" href="/studio" key={s.name}>
              <img src={s.img} alt={`${s.name} room style`} loading="lazy" />
              <span className="style-label"><strong>{s.name}</strong><span>{s.note}</span></span>
            </a>
          ))}
        </div>
      </section>

      <section className="dark-band">
        <div className="section" id="example">
          <div className="section-head">
            <div>
              <span className="kicker">Shop the look</span>
              <h2>How it works, in pictures</h2>
            </div>
            <p>Tap a number on the picture. See the product. See the price. Drag the slider to compare before and after.</p>
          </div>
          <div className="flow">
            <div className="flow-room" aria-label="Example room with numbered items">
              <BeforeAfter src={EXAMPLE_IMG} alt="Example living room redesign with numbered items" />
              <span className="hotspot" style={{ left: "48%", top: "57%" }}>1</span>
              <span className="hotspot" style={{ left: "61%", top: "36%" }}>2</span>
              <span className="hotspot" style={{ left: "27%", top: "80%" }}>3</span>
            </div>
            <div className="flow-items">
              <div className="flow-item"><span className="flow-num">1</span><div><strong>Sofa</strong><span>Closest match first · Wayfair</span></div><b>$499</b></div>
              <div className="flow-item"><span className="flow-num">2</span><div><strong>Floor lamp</strong><span>Similar alternative · Amazon</span></div><b>$89</b></div>
              <div className="flow-item"><span className="flow-num">3</span><div><strong>Rug</strong><span>Similar alternative · Walmart</span></div><b>$129</b></div>
              <div className="budget-meter" aria-hidden="true"><i style={{ width: "72%" }} /></div>
              <div className="flow-total"><span>Total for the room</span><b>$717 of $1,000</b></div>
              <p className="flow-note">These are example prices to show how it works. In your own design, every product, price and Buy link is real. Some links may earn us a commission at no extra cost to you.</p>
              <a className="cta" href="/studio">Try it free</a>
            </div>
          </div>
        </div>
      </section>

      <Plans />

      <section className="section" id="faq">
        <div className="section-head">
          <div>
            <span className="kicker">Questions</span>
            <h2>Good to know</h2>
          </div>
          <p>Plain answers, no small print tricks.</p>
        </div>
        <div className="faq">
          {FAQS.map((f) => (
            <details key={f.q}>
              <summary>{f.q}</summary>
              <p>{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      <p className="strip">Made for real homes in Canada and the US. Your first 5 designs are free, with no account and no card.</p>
    </main>
  );
}
