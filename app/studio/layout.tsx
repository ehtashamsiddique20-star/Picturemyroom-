import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Design Studio",
  description:
    "Upload a photo of your room, pick a style and budget, and get an AI redesign with a before and after view. It is free to use, with 5 free trial designs, no account and no watermark.",
};

export default function StudioLayout({ children }: { children: React.ReactNode }) {
  return children;
}
