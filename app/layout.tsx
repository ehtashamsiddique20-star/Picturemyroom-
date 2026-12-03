import type { ReactNode } from "react";
import "./globals.css";

export const metadata = {
  metadataBase: new URL("https://picturemyroom.com"),
  title: {
    default: "PictureMyRoom — AI Room Design & AI Interior Design from a Photo",
    template: "%s | PictureMyRoom — AI Interior Design",
  },
  description:
    "Free AI interior designer: upload a photo of your living room, bedroom or any space and get an AI room redesign in seconds — real shoppable furniture matched to your picture, inside your budget. 5 free designs a day, no watermark.",
  keywords: [
    "AI interior design", "AI room design", "AI room designer", "interior design app",
    "room redesign from photo", "AI home design", "virtual room designer",
    "living room design ideas", "bedroom makeover", "AI interior designer Canada",
  ],
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    url: "https://picturemyroom.com",
    siteName: "PictureMyRoom",
    title: "PictureMyRoom — AI Room Design from a Photo",
    description:
      "Upload a room photo, get a redesign in your style with real furniture matched to the picture — inside your budget. Free to start.",
  },
  twitter: {
    card: "summary_large_image",
    title: "PictureMyRoom — AI Room Design from a Photo",
    description:
      "Upload a room photo, get a redesign in your style with real furniture matched to the picture — inside your budget.",
  },
  robots: { index: false, follow: false },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "WebApplication",
  name: "PictureMyRoom",
  url: "https://picturemyroom.com",
  applicationCategory: "DesignApplication",
  operatingSystem: "Web",
  description:
    "AI interior design app: upload a photo of your room and get a redesign in your style, with real furniture matched to what's in the picture, inside your budget.",
  offers: { "@type": "Offer", price: "0", priceCurrency: "CAD" },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <header className="nav">
          <a className="logo" href="/">Picture<span>My</span>Room</a>
          <nav>
            <a href="/">Home</a>
            <a href="/studio">Studio</a>
            <a href="/privacy">Privacy</a>
          </nav>
        </header>
        {children}
        <footer className="site">
          <a href="/privacy">Privacy Policy</a>
          {" · "}© PictureMyRoom
        </footer>
      </body>
    </html>
  );
}
