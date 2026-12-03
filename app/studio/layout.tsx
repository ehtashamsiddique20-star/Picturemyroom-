import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Design Studio — PictureMyRoom",
  description:
    "Upload a photo of your room, pick a style and budget, and get an AI redesign with a before-and-after view. Free — 5 designs a day, no watermark.",
};

export default function StudioLayout({ children }: { children: React.ReactNode }) {
  return children;
}
