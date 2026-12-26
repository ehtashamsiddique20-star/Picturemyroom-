import type { Metadata } from "next";
import { pageMetadata } from "../seo";
import Breadcrumbs from "../Breadcrumbs";

// Account pages stay out of search results on purpose. The page still
// gets a proper title, description and sharing card.
export const metadata: Metadata = {
  ...pageMetadata({
    title: "Sign In or Create Your Free Account",
    description: "Sign in to PictureMyRoom or create a free account. Your first 5 designs are free with no account, then 2 designs a week with a free account. No card required.",
    path: "/login",
    keywords: ["PictureMyRoom sign in", "PictureMyRoom account"],
  }),
  robots: { index: false, follow: true },
};

export default function LoginLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <div className="wrap" style={{ paddingBottom: 0 }}>
        <Breadcrumbs items={[{ name: "Home", path: "/" }, { name: "Sign in", path: "/login" }]} />
      </div>
      {children}
    </>
  );
}
