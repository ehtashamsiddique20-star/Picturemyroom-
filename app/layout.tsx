import type { ReactNode } from "react";

export const metadata = {
  title: "PictureMyRoom — AI Interior Design",
  description:
    "Upload a photo of your room and get a redesign in your style, with real furniture you can buy — matched to what's actually in the picture.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body style={{ fontFamily: "system-ui, sans-serif", margin: 0, color: "#1a1a1a" }}>
        {children}
        <footer style={{ padding: "24px", textAlign: "center", fontSize: 14, color: "#666" }}>
          <a href="/privacy">Privacy Policy</a>
          {" · "}© PictureMyRoom
        </footer>
      </body>
    </html>
  );
}
