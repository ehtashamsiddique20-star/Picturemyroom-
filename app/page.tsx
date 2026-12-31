import Plans from "./Plans";
import BeforeAfter from "./BeforeAfter";
import JsonLd from "./JsonLd";
import { pageMetadata, faqJsonLd } from "./seo";
import { STYLES } from "./styles-data";
import { GUIDES } from "./guides-data";

export const metadata = pageMetadata({
  title: "AI Interior Design From Your Room Photo",
  description: "Free AI interior designer for Canada and the US. Upload a room photo, get a redesign in about a minute, and shop real furniture inside your budget. First 2 designs free.",
  path: "/",
  keywords: ["AI interior design", "AI room redesign", "room redesign from photo", "AI interior designer Canada", "shoppable furniture", "budget room makeover"],
});

const HERO_IMG =
  "https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?w=1200&q=80&auto=format&fit=crop";
const EXAMPLE_IMG =
  "https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?w=1400&q=80&auto=format&fit=crop";


const FAQS = [
  {
    q: "How many designs do I get for free?",
    a: "Your first 2 designs are free and you do not need an account. After that, a free account gives you 1 design every week. Gold gives you 100 designs a month and Premium gives you 200 designs a month.",
  },
  {
    q: "Will the furniture in my design be real?",
    a: "Yes. Designs are built around real products from real retailers. Tap a numbered item and the exact planned product comes first when it is style compatible. Otherwise the closest real match is labelled clearly, with similar alternatives after it. Every price and Buy link in your own design is real.",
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

const howToJsonLd = {
  "@context": "https://schema.org",
  "@type": "HowTo",
  name: "How to redesign a room from a photo with PictureMyRoom",
  description: "Upload a room photo, pick a style and budget, see the redesign, then tap numbered items to shop real furniture.",
  totalTime: "PT1M",
  step: [
    { "@type": "HowToStep", position: 1, name: "Take a photo of your room", text: "Take a photo of your room or upload one you already have." },
    { "@type": "HowToStep", position: 2, name: "Pick a style and set your budget", text: "Choose an interior design style and set one total budget for the whole room." },
    { "@type": "HowToStep", position: 3, name: "See your new room", text: "See your redesigned room with a before and after view. Your walls, windows and layout stay the same." },
    { "@type": "HowToStep", position: 4, name: "Tap any item to shop it", text: "Tap a numbered item to see the exact planned product first when style compatible, or a labelled closest real match, with its price and store." },
  ],
};

export default function Home() {
  return (
    <main>
      <JsonLd data={[faqJsonLd(FAQS), howToJsonLd]} />
      <section className="hero-shell">
        <div className="hero-copy">
          <span className="eyebrow">AI interior design from your photo</span>
          <h1>Your room, <em>beautifully redesigned</em> in about a minute.</h1>
          <p>
            Upload one photo and see your own room redesigned in your style, with real
            furniture matched to the picture and a budget that stays under control.
          </p>
          <div className="hero-actions">
            <a className="cta" href="/studio">Design my room free</a>
            <a className="btn-secondary" href="#how">See how it works</a>
          </div>
          <div className="trust-row">
            <span>2 free designs, no account</span>
            <span>No card required</span>
            <span>No watermark</span>
            <span>Canada and US</span>
          </div>
        </div>
        <div className="showcase">
          <div className="photo-card">
            <div className="photo-inner">
              <BeforeAfter src={HERO_IMG} alt="Living room redesigned by PictureMyRoom AI interior design from a room photo" priority />
            </div>
          </div>
          <div className="before-card" aria-hidden="true">
            <img src={HERO_IMG} alt="" width={400} height={300} loading="lazy" decoding="async" />
            <span>Your photo</span>
          </div>
          <div className="price-chip">
            <strong>Room total $717</strong>
            <span>Inside a $1,000 budget. Example prices.</span>
            <div className="budget-meter" style={{ marginTop: 10 }}><i style={{ width: "72%" }} /></div>
          </div>
          <div className="mini-card">
            <strong>Exact item first</strong>
            <p>Tap a number on your design. The exact planned product comes first when style compatible. Closest real matches and alternatives are labelled honestly.</p>
          </div>
        </div>
      </section>

      <div className="trust-strip">
        <p>Shop real pieces from retailers you know</p>
        <div className="retailers">
          <span>Wayfair</span><span>Walmart</span><span>Best Buy</span><span>Crate &amp; Barrel</span>
          <span>CB2</span><span>The Brick</span><span>JYSK</span>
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
          <div className="card"><div className="icon">2</div><h3>Free to start</h3><p>2 free trial designs with no account, then 1 design a week with a free account. No card and no watermark.</p></div>
          <div className="card"><div className="icon">✓</div><h3>Honest product matching</h3><p>The exact planned product comes first when style compatible. Closest real matches are never presented as exact, and alternatives are clearly labelled.</p></div>
          <div className="card"><div className="icon">$</div><h3>Your budget is the ceiling</h3><p>Pick a budget and the room plan stays inside it. There are always options that fit.</p></div>
          <div className="card"><div className="icon">♥</div><h3>Keep what you love</h3><p>Redesign around the furniture you already own, inside your real room.</p></div>
          <div className="card"><div className="icon">⚡</div><h3>Fast by design</h3><p>Your beautiful design usually arrives in 30 to 90 seconds. We show each step while you wait.</p></div>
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
          <p>Nine featured styles, from Warm Minimalist to South Asian. Open a style to learn what makes it work, then try it on your room.</p>
        </div>
        <div className="styles-grid">
          {STYLES.map((s) => (
            <a className="style-card" href={`/styles/${s.slug}`} key={s.slug} aria-label={`${s.name} interior design ideas`}>
              <img src={s.img} alt={s.imgAlt} width={800} height={1000} loading="lazy" decoding="async" />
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
              <BeforeAfter src={EXAMPLE_IMG} alt="Example AI living room redesign with numbered shoppable furniture items" />
              <span className="hotspot" style={{ left: "48%", top: "57%" }}>1</span>
              <span className="hotspot" style={{ left: "61%", top: "36%" }}>2</span>
              <span className="hotspot" style={{ left: "27%", top: "80%" }}>3</span>
            </div>
            <div className="flow-items">
              <div className="flow-item"><span className="flow-num">1</span><div><strong>Sofa</strong><span>The one in your design · Wayfair</span></div><b>$499</b></div>
              <div className="flow-item"><span className="flow-num">2</span><div><strong>Floor lamp</strong><span>Similar alternative · Best Buy</span></div><b>$89</b></div>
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

      <section className="section" id="guides">
        <div className="section-head">
          <div>
            <span className="kicker">Guides</span>
            <h2>Room design guides that help</h2>
          </div>
          <p>Practical advice for small rooms, real budgets and colours that last. Read a guide, then preview the ideas in your own room.</p>
        </div>
        <div className="grid">
          {GUIDES.map((g) => (
            <article className="card guide-index-card" key={g.slug}>
              <img src={g.img} alt={g.imgAlt} width={800} height={520} loading="lazy" decoding="async" />
              <h3><a href={`/guides/${g.slug}`}>{g.heading}</a></h3>
              <p>{g.lede}</p>
            </article>
          ))}
        </div>
        <p style={{ textAlign: "center", marginTop: 22 }}>
          <a className="btn-secondary" href="/guides">Read all room design guides</a>
        </p>
      </section>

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

      <p className="strip">Made for real homes in Canada and the US. Your first 2 designs are free, with no account and no card.</p>
    </main>
  );
}
