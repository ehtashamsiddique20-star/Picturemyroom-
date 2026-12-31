import type { Metadata, Viewport } from "next";
import "./globals.css";
import Header from "./Header";
import AnalyticsConsent, { AnalyticsChoicesButton } from "./AnalyticsConsent";
import MobileCta from "./MobileCta";
import JsonLd from "./JsonLd";
import { SITE_URL, SITE_NAME } from "./seo";
import { SEARCH_INDEXING_ENABLED } from "./search-indexing";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#3b2314",
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "AI Interior Design From Your Room Photo | PictureMyRoom", template: "%s | PictureMyRoom" },
  description: "Free AI interior designer for Canada and the US. Upload a room photo, get a redesign in about a minute, and shop real furniture inside your budget. First 2 designs free.",
  keywords: ["AI interior design", "AI room redesign", "room redesign from photo", "AI interior designer Canada", "shoppable furniture", "budget room makeover", "virtual room designer"],
  applicationName: SITE_NAME,
  authors: [{ name: "Picture My Room", url: SITE_URL }],
  creator: "Picture My Room",
  publisher: "Picture My Room",
  category: "Interior design",
  alternates: { canonical: SITE_URL, languages: { "en-CA": SITE_URL, "en-US": SITE_URL, "x-default": SITE_URL } },
  // The search block lives in app/search-indexing.ts. Tash approved
  // lifting it after the SEO build is deployed and verified.
  robots: SEARCH_INDEXING_ENABLED
    ? { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 } }
    : { index: false, follow: false },
  openGraph: {
    title: "AI Interior Design From Your Room Photo | PictureMyRoom",
    description: "Upload a room photo, see your own room redesigned, and shop real furniture matched to the picture inside your budget. First 2 designs free.",
    url: SITE_URL,
    siteName: SITE_NAME,
    locale: "en_CA",
    type: "website",
    images: [{ url: "/opengraph-image", width: 1200, height: 630, alt: "PictureMyRoom AI interior design from your room photo" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "AI Interior Design From Your Room Photo | PictureMyRoom",
    description: "Upload a room photo, see your own room redesigned, and shop real furniture matched to the picture inside your budget.",
    images: [{ url: "/opengraph-image", alt: "PictureMyRoom AI interior design from your room photo" }],
  },
  verification: { other: { "fo-verify": "2f0e4509-d309-4aef-ba94-cd8b19907da3" } },
  formatDetection: { telephone: false },
  other: { "geo.region": "CA-NS", "geo.placename": "Nova Scotia, Canada" },
};

// Organization, WebSite and WebApplication structured data. Prices match
// the visible plans. No ratings or reviews are claimed.
const siteJsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": `${SITE_URL}/#organization`,
      name: "Picture My Room",
      alternateName: SITE_NAME,
      url: SITE_URL,
      logo: `${SITE_URL}/icon.svg`,
      email: "contact@picturemyroom.com",
      areaServed: ["CA", "US"],
      address: { "@type": "PostalAddress", addressRegion: "Nova Scotia", addressCountry: "CA" },
    },
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      name: SITE_NAME,
      url: SITE_URL,
      inLanguage: "en-CA",
      publisher: { "@id": `${SITE_URL}/#organization` },
    },
    {
      "@type": "WebApplication",
      "@id": `${SITE_URL}/#app`,
      name: SITE_NAME,
      url: SITE_URL,
      applicationCategory: "DesignApplication",
      operatingSystem: "Web, Android",
      inLanguage: "en-CA",
      description: "AI interior design from your room photo, with real furniture matched to the design inside your budget. Made for Canada and the United States.",
      offers: [
        { "@type": "Offer", name: "Free", price: "0", priceCurrency: "CAD", description: "2 free trial designs with no account, then 1 design a week with a free account." },
        { "@type": "Offer", name: "Gold monthly", price: "25", priceCurrency: "CAD", description: "100 designs a month, saved projects on your device and downloads.", priceSpecification: { "@type": "UnitPriceSpecification", price: "25", priceCurrency: "CAD", billingDuration: "P1M" } },
        { "@type": "Offer", name: "Gold yearly", price: "249", priceCurrency: "CAD", description: "100 designs a month, saved projects on your device, downloads, allowance resets monthly.", priceSpecification: { "@type": "UnitPriceSpecification", price: "249", priceCurrency: "CAD", billingDuration: "P1Y" } },
        { "@type": "Offer", name: "Premium monthly", price: "45", priceCurrency: "CAD", description: "200 designs a month, saved projects on your device, downloads and commercial use.", priceSpecification: { "@type": "UnitPriceSpecification", price: "45", priceCurrency: "CAD", billingDuration: "P1M" } },
        { "@type": "Offer", name: "Premium yearly", price: "449", priceCurrency: "CAD", description: "200 designs a month, saved projects on your device, downloads, commercial use, allowance resets monthly.", priceSpecification: { "@type": "UnitPriceSpecification", price: "449", priceCurrency: "CAD", billingDuration: "P1Y" } },
      ],
    },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-CA">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@500;600;700&family=Manrope:wght@400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
        <link rel="preconnect" href="https://images.unsplash.com" />
        <link rel="dns-prefetch" href="https://images.unsplash.com" />
      </head>
      <body>
        {/* Google Analytics loads only after the visitor accepts in
            the consent banner. See app/AnalyticsConsent.tsx. */}
        <a className="skip-link" href="#main">Skip to main content</a>
        <JsonLd data={siteJsonLd} />
        <Header />
        <div id="main">{children}</div>
        <footer className="site-footer">
          <span className="footer-brand">PictureMyRoom</span>
          <span>AI interior design from your room photo, made for Canada and the US. Your first 2 designs are free with no account, then 1 free design a week with a free account. No card required.</span>
          <nav className="footer-links" aria-label="Footer">
            <a href="/studio">Design Studio</a>{" · "}
            <a href="/styles">Interior design styles</a>{" · "}
            <a href="/guides">Room design guides</a>{" · "}
            <a href="/#plans">Plans and prices</a>{" · "}
            <a href="/about">About PictureMyRoom</a>{" · "}
            <a href="/login">Sign in</a>{" · "}
            <a href="/privacy">Privacy Policy and Affiliate Disclosure</a>
            {process.env.NODE_ENV === "production" && (
              <>
                {" · "}
                <AnalyticsChoicesButton />
              </>
            )}
          </nav>
          <span className="footer-links">© PictureMyRoom · Nova Scotia, Canada · contact@picturemyroom.com</span>
        </footer>
        {process.env.NODE_ENV === "production" && <AnalyticsConsent />}
        <MobileCta />
        <script type="text/javascript" src="https://s.skimresources.com/js/314376X1803180.skimlinks.js"></script>
      </body>
    </html>
  );
}
