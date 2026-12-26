import { pageMetadata } from "../seo";
import Breadcrumbs from "../Breadcrumbs";
import JsonLd from "../JsonLd";
import { STYLES } from "../styles-data";
import { SITE_URL } from "../seo";

export const metadata = pageMetadata({
  title: "Interior Design Styles You Can Try on Your Room",
  description: "Nine interior design styles you can preview on your own room photo, from Warm Minimalist and South Asian to Scandinavian, Boho and Industrial. First 5 designs free.",
  path: "/styles",
  keywords: ["interior design styles", "room style ideas", "AI interior design styles", "home decor styles Canada"],
});

export default function StylesIndex() {
  const itemList = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "Interior design styles on PictureMyRoom",
    itemListElement: STYLES.map((s, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: `${s.name} interior design`,
      url: `${SITE_URL}/styles/${s.slug}`,
    })),
  };
  return (
    <main className="section">
      <Breadcrumbs items={[{ name: "Home", path: "/" }, { name: "Styles", path: "/styles" }]} />
      <JsonLd data={itemList} />
      <div className="section-head">
        <div>
          <span className="kicker">Styles</span>
          <h1>Interior design styles for your room</h1>
        </div>
        <p>Pick a style, read what makes it work, then see it in your own room. Upload one photo in the Studio and your first 5 designs are free with no account.</p>
      </div>
      <div className="styles-grid">
        {STYLES.map((s) => (
          <a className="style-card" href={`/styles/${s.slug}`} key={s.slug} aria-label={`${s.name} interior design ideas`}>
            <img src={s.img} alt={s.imgAlt} width={800} height={1000} loading="lazy" decoding="async" />
            <span className="style-label"><strong>{s.name}</strong><span>{s.note}</span></span>
          </a>
        ))}
      </div>
      <p className="strip">
        Not sure which style fits your home? Read our <a href="/guides/choosing-room-colours">guide to choosing room colours</a> or
        start with <a href="/styles/warm-minimalist">warm minimalist design</a>, then compare styles on the same photo in the <a href="/studio">Design Studio</a>.
      </p>
    </main>
  );
}
