import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { pageMetadata, faqJsonLd, SITE_URL } from "../../seo";
import Breadcrumbs from "../../Breadcrumbs";
import JsonLd from "../../JsonLd";
import { STYLES, styleBySlug } from "../../styles-data";
import { GUIDES } from "../../guides-data";

export function generateStaticParams() {
  return STYLES.map((s) => ({ slug: s.slug }));
}

export function generateMetadata({ params }: { params: { slug: string } }): Metadata {
  const style = styleBySlug(params.slug);
  if (!style) return {};
  return pageMetadata({
    title: style.title,
    description: style.description,
    path: `/styles/${style.slug}`,
    keywords: style.keywords,
    image: style.img,
    imageAlt: style.imgAlt,
  });
}

export default function StylePage({ params }: { params: { slug: string } }) {
  const style = styleBySlug(params.slug);
  if (!style) notFound();
  const others = STYLES.filter((s) => s.slug !== style.slug).slice(0, 3);
  const guides = GUIDES.slice(0, 2);
  return (
    <main className="prose">
      <Breadcrumbs items={[{ name: "Home", path: "/" }, { name: "Styles", path: "/styles" }, { name: style.name, path: `/styles/${style.slug}` }]} />
      <JsonLd data={faqJsonLd(style.faqs)} />
      <span className="kicker">Interior design style</span>
      <h1>{style.name} interior design</h1>
      <p className="lede">{style.note}. See this style in your own room, from one photo, with real furniture matched to the design.</p>
      <img className="article-hero" src={style.img} alt={style.imgAlt} width={1200} height={800} loading="eager" decoding="async" />
      {style.intro.map((p) => <p key={p.slice(0, 24)}>{p}</p>)}
      <h2>{style.name} colours that work</h2>
      <p>{style.colours}</p>
      <h2>Key {style.name.toLowerCase()} furniture pieces</h2>
      <ul>
        {style.furniture.map((f) => <li key={f}>{f}</li>)}
      </ul>
      <h2>{style.name} design on a budget</h2>
      {style.budget.map((p) => <p key={p.slice(0, 24)}>{p}</p>)}
      <h2>How PictureMyRoom does {style.name.toLowerCase()} design</h2>
      <p>{style.how}</p>
      <p>
        Plans stay simple. Your first 5 designs are free with no account, then 2 designs a week with a free account.
        Gold is $25 a month or $249 a year for 100 designs a month. Premium is $45 a month or $449 a year for 300 designs a month.
        See <a href="/#plans">plans and prices</a> for full details.
      </p>
      <p style={{ marginTop: 28 }}>
        <a className="cta" href="/studio">Try {style.name} on my room free</a>
      </p>
      <h2>{style.name} design questions</h2>
      <div className="faq">
        {style.faqs.map((f) => (
          <details key={f.q}>
            <summary>{f.q}</summary>
            <p>{f.a}</p>
          </details>
        ))}
      </div>
      <h2>More styles to compare</h2>
      <ul>
        {others.map((s) => (
          <li key={s.slug}><a href={`/styles/${s.slug}`}>{s.name} interior design ideas</a>. {s.note}.</li>
        ))}
        <li><a href="/styles">All nine interior design styles</a></li>
      </ul>
      <h2>Helpful room design guides</h2>
      <ul>
        {guides.map((g) => (
          <li key={g.slug}><a href={`/guides/${g.slug}`}>{g.heading}</a></li>
        ))}
      </ul>
      <p className="flow-note">
        Example style photo for illustration. In your own design, every product, price and Buy link is real.
        Some links may earn us a commission at no extra cost to you. Read the <a href="/privacy">affiliate disclosure</a>.
      </p>
    </main>
  );
}
