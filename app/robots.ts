import type { MetadataRoute } from "next";
import { SITE_URL } from "./seo";
import { SEARCH_INDEXING_ENABLED } from "./search-indexing";

// Controlled by the single publish switch in app/search-indexing.ts.
// Tash approved lifting the block after the SEO build is verified live.
export default function robots(): MetadataRoute.Robots {
  if (!SEARCH_INDEXING_ENABLED) {
    return { rules: { userAgent: "*", disallow: "/" } };
  }
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow: ["/api/"] },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
