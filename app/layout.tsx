import type { Metadata } from "next";
import { Inter, Poppins } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const poppins = Poppins({ subsets: ["latin"], weight: ["500", "600", "700"], variable: "--font-poppins", display: "swap" });

export const metadata: Metadata = {
  title: { default: "PictureMyRoom — AI Interior Design", template: "%s | PictureMyRoom" },
  description: "Free AI interior designer: upload a photo of your living room, bedroom or any space and get an AI room redesign in seconds — with real furniture matched to the picture and a budget that stays under control. 5 free designs a day, no card required.",
  robots: { index: false, follow: false },
};

const jsonLd = { "@context": "https://schema.org", "@type": "WebApplication", name: "PictureMyRoom", applicationCategory: "DesignApplication", operatingSystem: "Web", offers: { "@type": "Offer", price: "0", priceCurrency: "USD" } };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${poppins.variable}`}>
      <body>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
        <nav className="nav">
          <a className="logo" href="/"><span className="logo-mark" aria-hidden="true">P</span>PictureMyRoom</a>
          <div className="nav-links">
            <a href="/">Home</a>
            <a href="/studio">Studio</a>
            <a href="/privacy">Privacy</a>
          </div>
        </nav>
        {children}
        <footer className="site-footer">
          <span>PictureMyRoom — Free AI room redesigns. 5 free designs a day, no card required.</span>
          <span className="footer-links"><a href="/privacy">Privacy Policy</a>{" · "}© PictureMyRoom</span>
        </footer>
      </body>
    </html>
  );
}
