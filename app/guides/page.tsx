import { pageMetadata, SITE_URL } from "../seo";
import Breadcrumbs from "../Breadcrumbs";
import JsonLd from "../JsonLd";
import { GUIDES } from "../guides-data";

export const metadata = pageMetadata({
  title: "Room Design Guides for Real Homes and Budgets",
  description: "Plain, practical room design guides. Small living room ideas, furnishing on a budget, warm minimalist style and choosing colours that last.",
  path: "/guides",
  keywords: ["room design guides", "small living room ideas", "budget room makeover", "interior design tips"],
});

export default function Guides() {
  const itemList = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "PictureMyRoom room design guides",
    itemListElement: GUIDES.map((g, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: g.title,
      url: `${SITE_URL}/guides/${g.slug}`,
    })),
  };
  return (
    <main className="section">
      <Breadcrumbs items={[{ name: "Home", path: "/" }, { name: "Guides", path: "/guides" }]} />
      <JsonLd data={itemList} />
      <div className="section-head">
        <div>
          <span className="kicker">Guides</span>
          <h1>Room design guides</h1>
        </div>
        <p>Short, practical guides from the PictureMyRoom team. Each one helps you plan a real room with real furniture and a budget you choose.</p>
      </div>
      <div className="grid">
        {GUIDES.map((g) => (
          <article className="card guide-index-card" key={g.slug}>
            <img src={g.img} alt={g.imgAlt} width={800} height={520} loading="lazy" decoding="async" />
            <h2><a href={`/guides/${g.slug}`}>{g.heading}</a></h2>
            <p>{g.lede}</p>
            <p style={{ marginTop: 14 }}><a href={`/guides/${g.slug}`}>Read the guide</a></p>
          </article>
        ))}
      </div>
      <p className="strip">
        Ready to see the ideas in your own space? Browse <a href="/styles">interior design styles</a> or
        upload a photo in the <a href="/studio">Design Studio</a>. Your first 5 designs are free with no account.
      </p>
    </main>
  );
}
