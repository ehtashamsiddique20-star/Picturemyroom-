import type { ReactNode } from "react";
import "./globals.css";

export const metadata = {
  title: "PictureMyRoom — AI Interior Design",
  description:
    "Upload a photo of your room and get a redesign in your style, with real furniture you can buy — matched to what's actually in the picture.",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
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
