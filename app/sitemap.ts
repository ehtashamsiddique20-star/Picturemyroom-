import type { MetadataRoute } from "next";
import { SITE_URL } from "./seo";
import { STYLES } from "./styles-data";
import { GUIDES } from "./guides-data";

// Every indexable page. Sign in is left out on purpose, because account
// pages do not belong in search results.
export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date("2026-12-27");
  const page = (path: string, changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"], priority: number) => ({
    url: `${SITE_URL}${path === "/" ? "" : path}`,
    lastModified,
    changeFrequency,
    priority,
  });
  return [
    page("/", "weekly", 1),
    page("/studio", "weekly", 0.9),
    page("/styles", "weekly", 0.85),
    ...STYLES.map((s) => page(`/styles/${s.slug}`, "monthly", 0.8)),
    page("/guides", "weekly", 0.85),
    ...GUIDES.map((g) => page(`/guides/${g.slug}`, "monthly", 0.75)),
    page("/about", "monthly", 0.5),
    page("/privacy", "yearly", 0.3),
  ];
}
