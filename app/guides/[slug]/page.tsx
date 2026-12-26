import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { pageMetadata, faqJsonLd, SITE_URL } from "../../seo";
import Breadcrumbs from "../../Breadcrumbs";
import JsonLd from "../../JsonLd";
import { GUIDES, guideBySlug } from "../../guides-data";
import { styleBySlug } from "../../styles-data";

export function generateStaticParams() {
  return GUIDES.map((g) => ({ slug: g.slug }));
}

export function generateMetadata({ params }: { params: { slug: string } }): Metadata {
  const guide = guideBySlug(params.slug);
  if (!guide) return {};
  return pageMetadata({
    title: guide.title,
    description: guide.description,
    path: `/guides/${guide.slug}`,
    keywords: guide.keywords,
    type: "article",
    image: guide.img,
    imageAlt: guide.imgAlt,
  });
}

export default function GuidePage({ params }: { params: { slug: string } }) {
  const guide = guideBySlug(params.slug);
  if (!guide) notFound();
  const article = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: guide.title,
    description: guide.description,
    image: guide.img,
    inLanguage: "en-CA",
    datePublished: "2026-12-13",
    dateModified: "2026-12-26",
    author: { "@type": "Organization", name: "Picture My Room", url: SITE_URL },
    publisher: { "@id": `${SITE_URL}/#organization` },
    mainEntityOfPage: `${SITE_URL}/guides/${guide.slug}`,
  };
  const others = GUIDES.filter((g) => g.slug !== guide.slug);
  return (
    <main className="prose">
      <Breadcrumbs items={[{ name: "Home", path: "/" }, { name: "Guides", path: "/guides" }, { name: guide.heading, path: `/guides/${guide.slug}` }]} />
      <JsonLd data={[article, faqJsonLd(guide.faqs)]} />
      <span className="kicker">Room design guide</span>
      <h1>{guide.heading}</h1>
      <p className="lede">{guide.lede}</p>
      <img className="article-hero" src={guide.img} alt={guide.imgAlt} width={1200} height={800} loading="eager" decoding="async" />
      {guide.sections.map((section) => (
        <section key={section.heading}>
          <h2>{section.heading}</h2>
          {section.paragraphs.map((p) => <p key={p.slice(0, 24)}>{p}</p>)}
          {section.list ? (
            <ul>
              {section.list.map((item) => <li key={item}>{item}</li>)}
            </ul>
          ) : null}
        </section>
      ))}
      <p style={{ marginTop: 28 }}>
        <a className="cta" href="/studio">Preview my room free</a>
      </p>
      <h2>Common questions</h2>
      <div className="faq">
        {guide.faqs.map((f) => (
          <details key={f.q}>
            <summary>{f.q}</summary>
            <p>{f.a}</p>
          </details>
        ))}
      </div>
      <h2>Styles that suit this guide</h2>
      <ul>
        {guide.relatedStyles.map((slug) => {
          const s = styleBySlug(slug);
          return s ? (
            <li key={slug}><a href={`/styles/${s.slug}`}>{s.name} interior design ideas</a>. {s.note}.</li>
          ) : null;
        })}
      </ul>
      <h2>More room design guides</h2>
      <ul>
        {others.map((g) => (
          <li key={g.slug}><a href={`/guides/${g.slug}`}>{g.heading}</a></li>
        ))}
      </ul>
    </main>
  );
}
