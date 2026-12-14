import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "About PictureMyRoom",
  description: "PictureMyRoom redesigns a room from your own photo and matches every pictured item to real furniture you can buy within your budget.",
};

export default function About() {
  return (
    <main style={{ maxWidth: 760, margin: "0 auto", padding: "48px 24px", lineHeight: 1.7 }}>
      <h1>About PictureMyRoom</h1>
      <p>PictureMyRoom is an AI interior design service for Canada and the United States. You upload a photo of your room, choose a style and a total budget, and see a redesigned version of that same room. The walls, windows and layout stay where they are, so you can judge the idea in your real space before you spend anything.</p>
      <h2>Why we built it</h2>
      <p>Most room design tools show a beautiful picture and leave you to hunt for the furniture yourself. We wanted the picture and the shopping list to agree with each other. PictureMyRoom chooses real products first, builds the design around them, and lets you tap a number on the picture to see the piece, its price and the store that sells it.</p>
      <h2>How the matching works</h2>
      <p>When a design is ready, each numbered item opens a short list of real products. The piece used in the design appears first. Close alternatives appear after it and are labelled as alternatives. We never invent a product, a price or a purchase link. If an exact match is not available, we say so plainly and show the closest honest options.</p>
      <h2>Budgets come first</h2>
      <p>Your budget is a ceiling, not a suggestion. Tell us the total you want to spend and the plan is built to stay inside it. At lower budgets we can also point you toward second hand options, clearly labelled as used, so a small budget still gets a complete room.</p>
      <h2>Who runs PictureMyRoom</h2>
      <p>PictureMyRoom is operated by Picture My Room in Nova Scotia, Canada. Questions, corrections and product suggestions are welcome at contact@picturemyroom.com. You can also read our <a href="/privacy">privacy policy and affiliate disclosure</a> to see how photos, links and commissions are handled.</p>
      <p><a href="/studio">Try a free room design</a> or read our <a href="/guides">room design guides</a>.</p>
    </main>
  );
}
