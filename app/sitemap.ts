import type { MetadataRoute } from "next";

// Ready for launch day: when the robots block is lifted, this sitemap is what
// Google reads first. Until then robots.txt disallows all crawling.
export default function sitemap(): MetadataRoute.Sitemap {
  const base = "https://picturemyroom.com";
  return [
    { url: `${base}/`, changeFrequency: "weekly", priority: 1 },
    { url: `${base}/studio`, changeFrequency: "weekly", priority: 0.9 },
    { url: `${base}/guides`, changeFrequency: "weekly", priority: 0.8 },
    { url: `${base}/about`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${base}/privacy`, changeFrequency: "yearly", priority: 0.3 },
  ];
}
