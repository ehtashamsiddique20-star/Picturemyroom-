import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Room Design Guides",
  description: "Plain, practical guides to small living rooms, warm minimalist style and furnishing a room on a budget, from the PictureMyRoom team.",
};

export default function Guides() {
  return (
    <main style={{ maxWidth: 760, margin: "0 auto", padding: "48px 24px", lineHeight: 1.7 }}>
      <h1>Room design guides</h1>
      <p>Short, practical guides from the PictureMyRoom team. Each one is written to help you plan a real room with real furniture and a budget you choose.</p>

      <h2>Small living room ideas that actually fit</h2>
      <p>A small living room feels bigger when every piece earns its place. Start with the sofa, because it sets the scale for everything else. Choose a sofa that leaves a clear walking path to the door and the window. A sofa that fills the whole wall can look generous in a shop and crowded at home.</p>
      <p>Keep the floor visible where you can. Legs on the sofa and side tables let light pass underneath, which makes the room feel less packed. A rug should sit under the front legs of the seating. A rug that is too small breaks the room into pieces, while one that is large enough pulls the seating together.</p>
      <p>Use height instead of floor space. Curtains hung close to the ceiling make the window feel taller. One large piece of wall art usually looks calmer than several small frames competing with each other. Finish with a floor lamp in a dark corner rather than another table, because light in the corner makes the whole room feel wider.</p>
      <p>Before you buy anything, take a photo and try the layout in the <a href="/studio">PictureMyRoom Studio</a>. Seeing the same room with a smaller sofa or a lighter rug is faster than guessing from measurements alone.</p>

      <h2>How to furnish a room on a budget</h2>
      <p>Set one total budget for the whole room before you look at individual pieces. A total keeps you honest. If the sofa takes too much of it, you will see the problem early while you can still change course.</p>
      <p>Spend first on the pieces you touch every day. A comfortable sofa and a good rug change how a room feels more than decorative objects do. Save on side tables, lamps and wall art, where simple designs look clean and second hand pieces are often in excellent condition.</p>
      <p>Buy in the order the room needs. Seating first, then the rug, then lighting, then the finishing pieces. This order stops the common trap of spending the budget on small items and having nothing left for the furniture that matters.</p>
      <p>PictureMyRoom is built around this idea. Enter your total, such as $500, $1,000 or $2,000, and the design is planned to stay inside that ceiling. At lower budgets, clearly labelled second hand options can fill the gaps without pretending to be new.</p>

      <h2>Warm minimalist living room, explained simply</h2>
      <p>Warm minimalism keeps the calm of a minimalist room and removes the cold feeling. The shapes stay simple and the clutter stays low, but the colours and materials feel welcoming. Think cream walls, warm wood, soft fabric and one or two deeper tones for contrast.</p>
      <p>Start with a quiet base. A light sofa, a natural rug and pale curtains give the room its calm. Then add warmth through texture rather than pattern. A woven throw, a wooden side table and a lamp with a warm shade do more than a busy print would.</p>
      <p>Leave some empty space on purpose. A clear surface and an unfilled corner are part of the style. When every shelf is full, the room stops feeling restful. Choose fewer pieces and let each one be seen.</p>
      <p>If you like this look, choose Warm Minimalist in the <a href="/studio">Studio</a> and upload your room photo. You will see your own room in the style, with real pieces matched to the picture and prices shown before you decide.</p>

      <h2>Choosing colours you will still like next year</h2>
      <p>Large pieces should carry the colours you are sure about. Sofas and rugs are expensive to replace, so calm colours age better there. Put stronger colour in cushions, art and small objects that are easy to change when your taste moves on.</p>
      <p>Look at your room in morning and evening light before you commit. A colour that feels soft at noon can turn grey at night under warm bulbs. Your photo in PictureMyRoom is a useful first check, and a fabric sample at home is the final one.</p>
      <p>Repeat one colour three times in small ways. A cushion, a book cover and a vase in a related tone make the room feel planned without matching everything exactly.</p>
    </main>
  );
}
