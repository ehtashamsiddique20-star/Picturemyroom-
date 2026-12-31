// The nine featured interior design styles. Each one has its own landing
// page under /styles and is selectable in the Studio. Copy is original,
// plain and written for homeowners and renters in Canada and the US.
export type StylePage = {
  slug: string;
  name: string;
  studioName: string;
  note: string;
  title: string;
  description: string;
  keywords: string[];
  img: string;
  imgAlt: string;
  intro: string[];
  colours: string;
  furniture: string[];
  budget: string[];
  how: string;
  faqs: { q: string; a: string }[];
};

const img = (id: string) =>
  `https://images.unsplash.com/${id}?w=1200&q=80&auto=format&fit=crop`;

export const STYLES: StylePage[] = [
  {
    slug: "warm-minimalist",
    name: "Warm Minimalist",
    studioName: "Warm Minimalist",
    note: "Soft neutrals, calm and uncluttered",
    title: "Warm Minimalist Interior Design From Your Room Photo",
    description: "See your own room in warm minimalist style. Upload a photo, keep the calm neutrals and warm wood, and shop real furniture matched to the design within your budget.",
    keywords: ["warm minimalist interior design", "warm minimalist living room", "AI room redesign", "minimalist room makeover Canada"],
    img: img("photo-1586023492125-27b2c045efd7"),
    imgAlt: "Warm minimalist living room with a cream sofa, warm wood side table and soft natural light",
    intro: [
      "Warm minimalist design keeps the calm of a minimalist room and removes the cold feeling. Shapes stay simple and clutter stays low, but colours and materials feel welcoming. It suits small apartments, family living rooms and bedrooms where you want rest without a bare look.",
      "The style works because every piece has room to breathe. A quiet base lets texture do the talking. Woven fabric, warm wood and a soft rug add comfort without busy pattern.",
    ],
    colours: "Start with warm white, cream, oatmeal and soft beige on walls and large furniture. Add warm wood tones, then one deeper note such as clay, olive or charcoal in a cushion or throw. Avoid stark blue grey, which can make the room feel cold.",
    furniture: ["A low sofa in cream or oatmeal fabric with simple arms", "A natural fibre or soft wool look rug under the front legs of the seating", "Warm wood side tables with rounded edges", "One sculptural floor lamp with a warm shade", "Linen curtains hung close to the ceiling", "A single large piece of calm wall art"],
    budget: [
      "Spend first on the sofa and rug, because they set the calm base for the whole room.",
      "Save on side tables and wall art. Simple second hand wood pieces often fit this style perfectly.",
      "Set one total budget in PictureMyRoom, such as $500, $1,000 or $2,000, and the plan stays inside that ceiling.",
    ],
    how: "Upload your room photo, choose Warm Minimalist in the Studio and set your total budget. PictureMyRoom redesigns your actual room, keeping the walls, windows and layout. Tap any numbered item to see the exact planned product first when style compatible, or a labelled closest real match.",
    faqs: [
      { q: "Is warm minimalist good for a small living room?", a: "Yes. Light colours, low furniture and clear floor space make a small room feel larger. Keep a clear walking path and let the rug sit under the front legs of the sofa." },
      { q: "Can I keep my current sofa in a warm minimalist redesign?", a: "Yes. Tell PictureMyRoom what to keep and the redesign works around it. Your first 2 designs are free with no account." },
      { q: "What colours should I avoid in warm minimalist rooms?", a: "Avoid cold blue grey on large pieces. Choose warm neutrals instead, then add one deeper warm accent in small items you can change easily." },
    ],
  },
  {
    slug: "south-asian",
    name: "South Asian",
    studioName: "South Asian",
    note: "Rich colour, pattern and warmth",
    title: "South Asian Interior Design From Your Room Photo",
    description: "See your room in South Asian style with rich colour, pattern and warm wood. Upload a photo and shop real furniture matched to the design, in Canada and the US.",
    keywords: ["South Asian interior design", "South Asian living room ideas", "colourful room redesign", "AI interior design Canada"],
    img: "/styles/south-asian.webp",
    imgAlt: "South Asian inspired living room with rich colour, patterned textiles and warm wood furniture",
    intro: [
      "South Asian interior design is generous with colour, pattern and texture. Deep jewel tones sit beside warm wood, brass details and layered textiles. The room feels welcoming and personal, made for family gathering and everyday comfort.",
      "The key is balance. Rich colour needs a calm anchor, such as a solid sofa or a warm neutral wall, so pattern can shine without overwhelming the space.",
    ],
    colours: "Build on warm neutrals or deep warm tones, then layer emerald, marigold, rust, plum or deep teal in cushions, rugs and art. Brass and warm wood tie the colours together. Repeat each strong colour in two or three small places.",
    furniture: ["A solid, comfortable sofa that anchors the colour around it", "A patterned rug with a rich border", "Carved or warm wood side tables and storage", "Layered cushions in mixed pattern and plain velvet", "Brass or warm metal lamps", "Textile wall hangings or framed art with colour"],
    budget: [
      "Put colour in cushions, throws and art first. They cost less and are easy to change.",
      "One good patterned rug carries the style further than several small decorative pieces.",
      "Second hand wood furniture often suits this style well and keeps the total inside your budget.",
    ],
    how: "Upload your room photo, choose South Asian in the Studio and set your budget. PictureMyRoom keeps your real walls, windows and layout, then builds the design around real products. Tap a numbered item to see the exact planned product first when style compatible, or a labelled closest real match and honest alternatives after it.",
    faqs: [
      { q: "How do I use rich colour without making the room feel dark?", a: "Keep one large surface calm, such as the sofa or the walls. Then layer colour in the rug, cushions and art. Good warm lighting in the corners keeps the room bright." },
      { q: "Does South Asian style work in a rental home?", a: "Yes. Cushions, rugs, curtains, lamps and art carry the style without paint or permanent changes. Tell PictureMyRoom your room is a rental and keep the pieces you own." },
      { q: "Can I see my own room in South Asian style for free?", a: "Yes. Your first 2 designs are free with no account. A free account then gives you 1 design a week." },
    ],
  },
  {
    slug: "modern",
    name: "Modern",
    studioName: "Modern",
    note: "Clean lines, open space, nothing extra",
    title: "Modern Interior Design From Your Room Photo",
    description: "Redesign your room in modern style from one photo. Clean lines, open space and real shoppable furniture matched to the picture, within the budget you set.",
    keywords: ["modern interior design", "modern living room ideas", "AI room redesign from photo", "modern room makeover"],
    img: "/styles/modern.webp",
    imgAlt: "Modern living room with clean lines, a low sofa and large windows",
    intro: [
      "Modern interior design is built on clean lines, open space and honest materials. Furniture sits low, storage hides clutter and every piece earns its place. The result feels calm, bright and easy to live in.",
      "Modern rooms suit open plan homes, condos and anyone who wants less visual noise. The style is simple to maintain because there is less to clean and less to go wrong.",
    ],
    colours: "Use white, warm grey, black and natural wood as the base. Add one accent colour, such as deep green, navy or rust, in a chair, rug or piece of art. Keep the palette tight so the room reads as one idea.",
    furniture: ["A low, straight lined sofa in a solid fabric", "A slim coffee table in wood, stone look or black metal", "Closed storage that hides everyday clutter", "A large plain rug that defines the seating area", "One statement floor lamp or pendant light", "Large scale art with plenty of empty wall around it"],
    budget: [
      "Buy fewer, better pieces. One good sofa beats three small items that fight each other.",
      "Flat pack storage with clean fronts gives the modern look at a fair price.",
      "Set your total budget first. PictureMyRoom plans the whole room inside that ceiling.",
    ],
    how: "Upload a photo, choose Modern in the Studio and set your budget. Your room keeps its real shape while the furniture, colours and lighting change. Tap any numbered piece to shop the exact planned product first when style compatible, or a labelled closest real match.",
    faqs: [
      { q: "What is the difference between modern and minimalist design?", a: "Modern design uses clean lines and open space but still allows comfort and one accent colour. Minimalist design goes further and removes almost everything that is not needed." },
      { q: "Is modern style good for families with children?", a: "Yes, with the right fabric. Choose a washable or stain resistant sofa cover, rounded table edges and closed storage for toys." },
      { q: "How much does a modern room makeover cost?", a: "It depends on your total. PictureMyRoom works to the budget you set, from a small refresh to a full room, and shows real prices before you buy." },
    ],
  },
  {
    slug: "scandinavian",
    name: "Scandinavian",
    studioName: "Scandinavian",
    note: "Light wood and airy space",
    title: "Scandinavian Interior Design From Your Room Photo",
    description: "See your room in Scandinavian style. Light wood, white walls and cosy textiles, redesigned from your photo with real furniture matched to your budget.",
    keywords: ["Scandinavian interior design", "Scandi living room ideas", "light wood room design", "AI interior designer"],
    img: img("photo-1598928506311-c55ded91a20c"),
    imgAlt: "Scandinavian living room with light wood furniture, white walls and soft textiles",
    intro: [
      "Scandinavian design comes from homes that make the most of long winters and limited daylight. White walls, pale wood and soft textiles keep rooms bright, while wool, linen and candlelight warmth keep them cosy.",
      "It is one of the easiest styles to live with. The palette is forgiving, the furniture is practical and the room still feels warm in every season.",
    ],
    colours: "Keep walls and large pieces white or very pale. Add light oak or pine, soft grey and muted blue or sage in textiles. A little black in a lamp or frame gives the pale palette definition.",
    furniture: ["A pale fabric sofa with wooden legs", "Light wood coffee and side tables", "A soft wool look rug in cream or light grey", "Open shelving styled with a few calm objects", "Paper or linen shade lamps for soft light", "Plants in simple ceramic pots"],
    budget: [
      "Light wood second hand pieces are common and often well made. Check joints and legs before you buy.",
      "Textiles carry the cosy feeling, so a good throw and cushions go a long way.",
      "Keep the big pieces pale and simple, then refresh the room with small seasonal changes.",
    ],
    how: "Upload your photo, choose Scandinavian in the Studio and set your total budget. PictureMyRoom redesigns your real room and matches each numbered item to real products in Canada and the US.",
    faqs: [
      { q: "Does Scandinavian style work in a dark room?", a: "Yes. It was made for low light. Pale walls, light wood and layered lamps brighten the room, and mirrors can bounce window light further." },
      { q: "How do I stop a Scandinavian room feeling plain?", a: "Add texture. Wool, linen, woven baskets and wood grain give depth while the colours stay calm. One muted accent colour helps too." },
      { q: "Can I try Scandinavian style on my room for free?", a: "Yes. Your first 2 PictureMyRoom designs are free with no account and no card." },
    ],
  },
  {
    slug: "boho",
    name: "Boho",
    studioName: "Boho",
    note: "Layered textiles, plants and relaxed colour",
    title: "Boho Interior Design From Your Room Photo",
    description: "Redesign your room in relaxed boho style from one photo. Layered textiles, natural materials and plants, with real furniture matched to your budget.",
    keywords: ["boho interior design", "bohemian living room ideas", "boho room makeover", "AI room design"],
    img: img("photo-1616486338812-3dadae4b4ace"),
    imgAlt: "Boho living room with layered textiles, plants and relaxed natural furniture",
    intro: [
      "Boho design is relaxed, layered and personal. Natural materials, woven textures, plants and collected objects sit together without strict rules. The room feels lived in from day one, which is exactly the point.",
      "Boho suits renters and anyone who likes second hand finds. Pieces do not need to match. They need to feel good together.",
    ],
    colours: "Start with warm white, sand and terracotta tones. Layer rust, mustard, olive and faded blue in rugs, cushions and throws. Natural fibres keep strong colours feeling earthy rather than loud.",
    furniture: ["A comfortable sofa or daybed with layered cushions", "A vintage look patterned rug", "Rattan, cane or woven accent chairs", "Low wood tables with visible grain", "Floor cushions for flexible seating", "Plants at several heights in woven baskets"],
    budget: [
      "Boho is kind to small budgets. Second hand and vintage pieces are part of the look.",
      "Spend on the rug and seating comfort. Save on decor by collecting slowly.",
      "Tell PictureMyRoom your total budget and it will present options that fit, including labelled second hand finds at lower budgets.",
    ],
    how: "Upload your room photo, choose Boho in the Studio and set your budget. See your real room layered and relaxed, then tap any numbered item to shop the exact planned product first when style compatible, or a labelled closest real match.",
    faqs: [
      { q: "How do I keep boho style from looking messy?", a: "Repeat a few colours across the room and give every object a home. Layered is good. Random piles are not. Baskets and closed storage keep the calm." },
      { q: "Is boho style good for renters?", a: "Yes. Rugs, textiles, plants and freestanding furniture carry the style with no permanent changes to the home." },
      { q: "What plants work well in a boho room?", a: "Trailing plants on shelves, a tall plant in a corner and small pots on tables. Choose plants that match the light your room actually gets." },
    ],
  },
  {
    slug: "farmhouse",
    name: "Farmhouse",
    studioName: "Farmhouse",
    note: "Warm wood, comfort and country calm",
    title: "Farmhouse Interior Design From Your Room Photo",
    description: "See your room in farmhouse style. Warm wood, comfortable seating and country calm, redesigned from your photo with real shoppable furniture.",
    keywords: ["farmhouse interior design", "modern farmhouse living room", "farmhouse room makeover", "AI interior design"],
    img: img("photo-1567016432779-094069958ea5"),
    imgAlt: "Farmhouse style room with warm wood furniture and comfortable neutral seating",
    intro: [
      "Farmhouse design blends country comfort with clean, practical living. Warm wood, sturdy furniture and soft neutrals make a room that welcomes people in and stands up to daily family life.",
      "Modern farmhouse keeps the warmth and drops the clutter. Lines are simpler, colours are calmer and every piece is chosen to be used, not just looked at.",
    ],
    colours: "Use warm white, cream, soft sage and warm wood as the base. Add black metal in lamps and hardware for contrast. Natural linen and cotton textures keep the palette soft.",
    furniture: ["A deep, comfortable sofa in a washable neutral fabric", "A solid wood coffee table with storage", "Wood and black metal shelving or a hutch", "A woven or vintage look rug", "Lantern style lamps and warm lighting", "Baskets for blankets and everyday storage"],
    budget: [
      "Solid wood second hand tables and storage are often better value than new flat pack.",
      "Choose washable covers for seating. Comfort that survives family life saves money over time.",
      "Set one room total in PictureMyRoom and buy in order: seating, rug, lighting, finishing pieces.",
    ],
    how: "Upload a photo, choose Farmhouse in the Studio and set your budget. Your room keeps its real layout while the style changes around it. Tap numbered items to see real products and prices.",
    faqs: [
      { q: "What is modern farmhouse style?", a: "It keeps farmhouse warmth, wood and comfort, with cleaner lines and less decoration. The room feels calm and practical rather than themed." },
      { q: "Does farmhouse style work in a city apartment?", a: "Yes. Warm wood, neutral textiles and sturdy simple furniture bring the feeling without needing a country house." },
      { q: "Can I keep my wood furniture in a farmhouse redesign?", a: "Yes. Tell PictureMyRoom what to keep and the design will work around your pieces. Your first 2 designs are free." },
    ],
  },
  {
    slug: "mid-century-modern",
    name: "Mid Century Modern",
    studioName: "Mid Century Modern",
    note: "Tapered legs, warm wood, bold accents",
    title: "Mid Century Modern Interior Design From Your Room Photo",
    description: "Redesign your room in mid century modern style from one photo. Tapered legs, warm walnut tones and bold accents, with real furniture matched to the design.",
    keywords: ["mid century modern interior design", "mid century living room ideas", "retro room redesign", "AI room designer"],
    img: img("photo-1600607687939-ce8a6c25118c"),
    imgAlt: "Mid century modern living room with warm wood, tapered leg furniture and bold accent colour",
    intro: [
      "Mid century modern design pairs warm wood and tapered legs with clean shapes and confident colour. Pieces look sculptural but stay practical, which is why the style has lasted for decades.",
      "It works in living rooms, bedrooms and home offices. A few well chosen pieces carry the whole look, so the room never needs to feel crowded.",
    ],
    colours: "Anchor the room with walnut or teak tones and warm neutrals. Add mustard, burnt orange, olive or teal in one chair, cushions or art. Black and brass details sharpen the palette.",
    furniture: ["A sofa or lounge chair with tapered wooden legs", "A walnut look credenza or low storage unit", "A kidney or oval coffee table", "A sunburst or globe style lamp", "Geometric or abstract wall art", "A rug with a simple bold pattern"],
    budget: [
      "One strong lounge chair or credenza carries the style. Build around it slowly.",
      "Reproduction pieces in the same shapes cost far less than vintage originals.",
      "Second hand teak and walnut pieces appear often. Check drawers, legs and veneer before buying.",
    ],
    how: "Upload your room photo, choose Mid Century Modern in the Studio and set your total budget. PictureMyRoom redesigns your actual room and matches each numbered item to real products you can buy.",
    faqs: [
      { q: "How do I mix mid century pieces with furniture I own?", a: "Keep your largest piece neutral, then add mid century shape in a chair, side table or lamp. Warm wood tones help old and new pieces sit together." },
      { q: "Is mid century modern comfortable for daily living?", a: "Yes. Choose deeper seat cushions and good fabric on the sofa, and let the classic shapes show in chairs, tables and storage." },
      { q: "Can I preview mid century modern in my room free?", a: "Yes. Your first 2 designs are free with no account. A free account then gives you 1 design a week." },
    ],
  },
  {
    slug: "coastal",
    name: "Coastal",
    studioName: "Coastal",
    note: "Bright, breezy and relaxed",
    title: "Coastal Interior Design From Your Room Photo",
    description: "See your room in bright coastal style. Breezy neutrals, natural fibres and relaxed seating, redesigned from your photo with real furniture and honest prices.",
    keywords: ["coastal interior design", "coastal living room ideas", "beach style room makeover", "AI interior design"],
    img: "/styles/coastal.webp",
    imgAlt: "Coastal living room with bright neutrals, natural fibres and relaxed seating",
    intro: [
      "Coastal design brings the calm of the shore into everyday rooms. Bright neutrals, natural fibres and relaxed seating keep the space light and easy. It suits homes near the water and anyone who wants a brighter room inland.",
      "The modern coastal look is restrained. It uses texture and light rather than themed decoration, so the room stays fresh for years.",
    ],
    colours: "Build on white, sand, driftwood tones and soft blue or sea green. Natural jute, linen and light wood add warmth. Keep strong navy for one or two small accents.",
    furniture: ["A slipcovered or pale fabric sofa", "A jute or natural fibre rug", "Light wood or whitewashed side tables", "Woven baskets and natural storage", "Linen curtains that move with the light", "Simple coastal art in pale wood frames"],
    budget: [
      "Natural fibre rugs and baskets give the coastal feeling at a modest cost.",
      "Pale washable covers refresh existing seating without buying a new sofa.",
      "Set your total budget in PictureMyRoom and the room plan stays inside it, with real prices shown.",
    ],
    how: "Upload a photo, choose Coastal in the Studio and set your budget. See your real room bright and relaxed, then tap any numbered item to shop the exact planned product first when style compatible, or a labelled closest real match.",
    faqs: [
      { q: "How do I get coastal style without beach themed decor?", a: "Use colour and texture instead of objects. Sand, white, soft blue, jute and linen give the feeling without signs or shells." },
      { q: "Is coastal style practical with children and pets?", a: "Yes, with washable pale covers and a rug that hides everyday marks. Natural fibres are forgiving in busy homes." },
      { q: "Does coastal design work in a bedroom?", a: "Very well. Pale bedding, linen curtains and light wood make a calm room that feels bright in the morning." },
    ],
  },
  {
    slug: "industrial",
    name: "Industrial",
    studioName: "Industrial",
    note: "Raw materials, strong lines, warm contrast",
    title: "Industrial Interior Design From Your Room Photo",
    description: "Redesign your room in industrial style from one photo. Raw materials, black metal and warm wood, with real shoppable furniture matched to your budget.",
    keywords: ["industrial interior design", "industrial living room ideas", "loft style room design", "AI room redesign"],
    img: "/styles/industrial.webp",
    imgAlt: "Industrial living room with black metal, warm wood and strong clean lines",
    intro: [
      "Industrial design celebrates raw materials. Black metal, warm wood, brick tones and worn leather give a room strength and character. Soft textiles and warm lighting stop it feeling cold.",
      "It suits lofts, basements, home offices and living rooms that need definition. The style is durable, so pieces tend to age well.",
    ],
    colours: "Use charcoal, black, warm wood and brick or clay tones as the base. Add cream textiles and warm light for contrast. One deep green or rust accent can soften the palette.",
    furniture: ["A leather or dark fabric sofa with clean arms", "Wood and black metal shelving", "A solid wood coffee table with metal legs", "Edison style or black metal lamps", "A worn look rug in warm tones", "Large simple art or a black framed mirror"],
    budget: [
      "Metal and wood shelving gives the industrial look at many price points.",
      "Second hand wood tables and leather seating often improve with age in this style.",
      "Spend on lighting warmth. It is what makes industrial rooms feel welcoming at night.",
    ],
    how: "Upload your room photo, choose Industrial in the Studio and set your total budget. PictureMyRoom keeps your real room shape and matches each numbered item to real products in Canada and the US.",
    faqs: [
      { q: "How do I stop an industrial room feeling cold?", a: "Add warm wood, cream textiles, a rug with soft pile and warm lamps in the corners. Contrast is what makes the style comfortable." },
      { q: "Does industrial style work in a small apartment?", a: "Yes. Slim black metal frames and open shelving keep the room feeling open while adding character." },
      { q: "Can I try industrial style on my room for free?", a: "Yes. Your first 2 designs are free with no account and no card required." },
    ],
  },
];

export function styleBySlug(slug: string) {
  return STYLES.find((s) => s.slug === slug);
}
