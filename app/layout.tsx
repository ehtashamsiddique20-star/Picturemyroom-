import type { Metadata } from "next";
import { Cormorant_Garamond, Manrope } from "next/font/google";
import "./globals.css";
import Header from "./Header";

const cormorant = Cormorant_Garamond({ subsets: ["latin"], weight: ["500", "600", "700"], variable: "--font-cormorant", display: "swap" });
const manrope = Manrope({ subsets: ["latin"], weight: ["400", "500", "600", "700", "800"], variable: "--font-manrope", display: "swap" });

export const metadata: Metadata = {
  title: { default: "PictureMyRoom | AI Interior Design", template: "%s | PictureMyRoom" },
  description: "Free AI interior designer: upload a photo of your living room, bedroom or any space and get an AI room redesign in seconds, with real furniture matched to the picture and a budget that stays under control. Your first 5 designs are free with no account, then 2 free designs a week with a free account. No card required.",
  robots: { index: false, follow: false },
  verification: { other: { "fo-verify": "2f0e4509-d309-4aef-ba94-cd8b19907da3" } },
};

const jsonLd = { "@context": "https://schema.org", "@type": "WebApplication", name: "PictureMyRoom", applicationCategory: "DesignApplication", operatingSystem: "Web", offers: { "@type": "Offer", price: "0", priceCurrency: "USD" } };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${cormorant.variable} ${manrope.variable}`}>
      <body>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
        <Header />
        {children}
        <footer className="site-footer">
          <span>PictureMyRoom. Free AI room redesigns. Your first 5 designs are free with no account, then 2 free designs a week with a free account. No card required.</span>
          <span className="footer-links"><a href="/about">About</a>{" · "}<a href="/guides">Guides</a>{" · "}<a href="/privacy">Privacy Policy</a>{" · "}© PictureMyRoom</span>
        </footer>
        <div className="mobile-cta"><a className="cta" href="/studio">Design my room free</a></div>
        <script type="text/javascript" src="https://s.skimresources.com/js/314376X1803180.skimlinks.js"></script>
      </body>
    </html>
  );
}
