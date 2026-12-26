import type { Metadata } from "next";

// Shared SEO foundation for PictureMyRoom.
// Search engines stay blocked by robots.txt and the noindex setting in
// app/layout.tsx until Tash approves publishing. Everything here is
// ready for launch day, so lifting that block is the only step left.
export const SITE_URL = "https://picturemyroom.com";
export const SITE_NAME = "PictureMyRoom";
export const OG_IMAGE = "/opengraph-image";

type PageSeo = {
  title: string;
  description: string;
  path: string;
  keywords?: string[];
  type?: "website" | "article";
  image?: string;
  imageAlt?: string;
};

// One helper so every page gets a unique title, description, canonical
// address, OpenGraph card and Twitter card in the same correct shape.
export function pageMetadata({ title, description, path, keywords, type = "website", image, imageAlt }: PageSeo): Metadata {
  const url = `${SITE_URL}${path === "/" ? "" : path}`;
  const img = image ?? OG_IMAGE;
  const alt = imageAlt ?? "PictureMyRoom AI interior design. Upload a room photo and shop the redesign.";
  return {
    title,
    description,
    keywords,
    alternates: { canonical: url },
    openGraph: {
      title: `${title} | ${SITE_NAME}`,
      description,
      url,
      siteName: SITE_NAME,
      locale: "en_CA",
      type,
      images: [{ url: img, width: 1200, height: 630, alt }],
    },
    twitter: {
      card: "summary_large_image",
      title: `${title} | ${SITE_NAME}`,
      description,
      images: [{ url: img, alt }],
    },
  };
}

export function breadcrumbJsonLd(items: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      item: `${SITE_URL}${item.path === "/" ? "" : item.path}`,
    })),
  };
}

export function faqJsonLd(faqs: { q: string; a: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  };
}

