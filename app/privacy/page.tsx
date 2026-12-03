import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy Policy & Affiliate Disclosure — PictureMyRoom",
  description:
    "How PictureMyRoom handles your room photos and data, plus our affiliate disclosure: product links may earn us a commission at no extra cost to you.",
};

export default function Privacy() {
  return (
    <main className="privacy-page">
      <article className="privacy-card">
        <p className="privacy-kicker">PictureMyRoom</p>
        <h1>Privacy Policy & Affiliate Disclosure</h1>
        <p className="privacy-meta"><em>[LEGAL NAME] · Effective [EFFECTIVE DATE] · Contact: [CONTACT EMAIL] · [MAILING ADDRESS]</em></p>
        <p>
          This is the production placeholder for the full policy. The complete
          12-page draft (room photos and AI processing, affiliate tracking,
          subscriptions, cookies, retention and deletion) is on file and will be
          published here in full before affiliate and advertising applications
          are submitted.
        </p>
        <h2>Affiliate disclosure</h2>
        <p>
          Product links on PictureMyRoom may be affiliate links. If you buy
          through them, we may earn a commission at no extra cost to you.
        </p>
      </article>
    </main>
  );
}
