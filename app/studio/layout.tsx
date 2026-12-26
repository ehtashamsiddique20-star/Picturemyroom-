import { pageMetadata } from "../seo";
import Breadcrumbs from "../Breadcrumbs";

export const metadata = pageMetadata({
  title: "AI Room Design Studio From Your Photo",
  description: "Upload a photo of your room, pick a style and budget, and get an AI redesign with a before and after view. First 5 designs free, no account, no watermark. Canada and US.",
  path: "/studio",
  keywords: ["AI room design studio", "redesign my room", "AI room designer free", "room makeover from photo"],
});

export default function StudioLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <div className="wrap" style={{ paddingBottom: 0 }}>
        <Breadcrumbs items={[{ name: "Home", path: "/" }, { name: "Design Studio", path: "/studio" }]} />
      </div>
      {children}
    </>
  );
}
