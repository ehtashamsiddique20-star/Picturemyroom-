import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Design Studio — PictureMyRoom",
  description: "Upload a photo of your room, choose a style and budget, and get an AI redesign in seconds. 5 free designs a day, no card required.",
};

export default function StudioLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
