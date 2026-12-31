// Room design guides. Each guide has its own article page under /guides.
// Copy is original and practical, written for Canada and the United States.
export type Guide = {
  slug: string;
  title: string;
  heading: string;
  description: string;
  keywords: string[];
  img: string;
  imgAlt: string;
  lede: string;
  sections: { heading: string; paragraphs: string[]; list?: string[] }[];
  faqs: { q: string; a: string }[];
  relatedStyles: string[];
};

const img = (id: string) =>
  `https://images.unsplash.com/${id}?w=1200&q=80&auto=format&fit=crop`;

export const GUIDES: Guide[] = [
  {
    slug: "small-living-room-ideas",
    title: "Small Living Room Ideas That Actually Fit",
    heading: "Small living room ideas that actually fit",
    description: "Practical small living room ideas for Canada and US homes. Sofa scale, rug size, lighting and layout tips, plus how to preview the room from your own photo.",
    keywords: ["small living room ideas", "small apartment living room", "living room layout ideas", "AI room redesign"],
    img: img("photo-1586023492125-27b2c045efd7"),
    imgAlt: "Small living room with a right sized sofa, light rug and clear walking space",
    lede: "A small living room feels bigger when every piece earns its place. These are the choices that matter most, in the order to make them.",
    sections: [
      {
        heading: "Start with the sofa, because it sets the scale",
        paragraphs: [
          "Choose a sofa that leaves a clear walking path to the door and the window. A sofa that fills the whole wall can look generous in a shop and crowded at home. Measure the wall, then leave breathing room at both ends.",
          "Arms matter more than most people expect. Slim arms give you more seating width in the same footprint. Legs help too, because visible floor under the sofa makes the room feel less packed.",
        ],
      },
      {
        heading: "Get the rug size right",
        paragraphs: [
          "A rug should sit under the front legs of the seating. A rug that is too small breaks the room into pieces. One that is large enough pulls the seating together and makes the area feel planned.",
          "In a small room, a pale rug with subtle texture brightens the floor. Very dark rugs can make the floor area feel smaller, especially with dark flooring.",
        ],
      },
      {
        heading: "Use height instead of floor space",
        paragraphs: [
          "Curtains hung close to the ceiling make the window feel taller. One large piece of wall art usually looks calmer than several small frames competing with each other.",
          "Tall, narrow storage beats wide, low storage in most small rooms. It uses wall height and leaves the floor clearer for movement.",
        ],
        list: ["Hang curtains high and wide so more window shows", "Choose one large art piece over a busy gallery wall", "Use wall shelves for books and plants", "Keep the top of storage mostly clear"],
      },
      {
        heading: "Light the corners",
        paragraphs: [
          "Finish with a floor lamp in a dark corner rather than another table. Light in the corner makes the whole room feel wider, especially in Canadian and northern US winters when daylight is short.",
          "Layer light where you can. A ceiling light for cleaning, a floor lamp for evenings and a small table lamp for reading give the room more than one mood.",
        ],
      },
      {
        heading: "Preview before you buy",
        paragraphs: [
          "Before you buy anything, take a photo and try the layout in the PictureMyRoom Studio. Seeing the same room with a smaller sofa or a lighter rug is faster than guessing from measurements alone.",
          "Your first 2 designs are free with no account. Set your total budget and the plan stays inside it, with real products matched to the picture.",
        ],
      },
    ],
    faqs: [
      { q: "What sofa size works best in a small living room?", a: "Measure your wall and leave space at both ends. For many small rooms, a sofa around 70 to 84 inches wide with slim arms seats three without crowding the room." },
      { q: "Should a small living room have a coffee table?", a: "Yes, if it is slim or round. Round tables ease movement in tight spaces. Leave about 14 to 18 inches between the sofa and the table." },
      { q: "How can I preview a small living room layout?", a: "Upload a photo to PictureMyRoom, choose a style and budget, and see your real room redesigned. Tap numbered items to shop real pieces at real prices." },
    ],
    relatedStyles: ["warm-minimalist", "scandinavian", "modern"],
  },
  {
    slug: "furnish-a-room-on-a-budget",
    title: "How to Furnish a Room on a Budget",
    heading: "How to furnish a room on a budget",
    description: "A practical budget room makeover plan. Set one total, spend in the right order, save on the right pieces and preview real furniture inside your budget.",
    keywords: ["furnish a room on a budget", "budget room makeover", "cheap living room ideas", "room design on a budget Canada"],
    img: img("photo-1616486338812-3dadae4b4ace"),
    imgAlt: "Comfortable living room furnished on a budget with layered textiles and plants",
    lede: "A good budget room is not about buying the cheapest pieces. It is about spending in the right order, on the right things, inside one honest total.",
    sections: [
      {
        heading: "Set one total for the whole room",
        paragraphs: [
          "Set one total budget for the whole room before you look at individual pieces. A total keeps you honest. If the sofa takes too much of it, you will see the problem early while you can still change course.",
          "Write the total down and keep a running list. Small items add up quietly, and a list is what stops a budget room drifting over the line.",
        ],
      },
      {
        heading: "Spend where you touch every day",
        paragraphs: [
          "Spend first on the pieces you touch every day. A comfortable sofa and a good rug change how a room feels more than decorative objects do.",
          "Save on side tables, lamps and wall art. Simple designs look clean there, and second hand pieces are often in excellent condition.",
        ],
        list: ["Spend more: sofa comfort, rug quality, mattress and bedding", "Save more: side tables, lamps, frames, baskets, decor", "Buy second hand: solid wood tables, shelving, mirrors", "Buy new: soft furnishings you cannot wash well"],
      },
      {
        heading: "Buy in the order the room needs",
        paragraphs: [
          "Buy seating first, then the rug, then lighting, then the finishing pieces. This order stops the common trap of spending the budget on small items and having nothing left for the furniture that matters.",
          "Live with the big pieces for a week before buying decor. You will make better choices once you know how the room actually feels.",
        ],
      },
      {
        heading: "Use second hand finds with clear eyes",
        paragraphs: [
          "Facebook Marketplace, Kijiji in Canada, Craigslist in the US and local thrift or ReStore shops can fill gaps beautifully. Check joints, legs, drawers and smells in person where you can.",
          "PictureMyRoom follows the same rule. At lower budgets, clearly labelled second hand options can complete the room without pretending to be new.",
        ],
      },
      {
        heading: "Plan the whole room before spending",
        paragraphs: [
          "PictureMyRoom is built around this idea. Enter your total, such as $500, $1,000 or $2,000, and the design is planned to stay inside that ceiling.",
          "Tap any numbered item to see the exact planned product first when style compatible, or a labelled closest real match. Prices are real, so you can decide with full information.",
        ],
      },
    ],
    faqs: [
      { q: "How much should I budget to furnish a living room?", a: "It depends on what you already own. Many households plan between $500 and $2,500 for a refresh. PictureMyRoom works to the total you set and presents options that fit." },
      { q: "What should I buy first when furnishing on a budget?", a: "Seating first, then the rug, then lighting. Decor comes last, once the room works for daily life." },
      { q: "Can a whole room be done for $500?", a: "Yes, with second hand finds and careful order. Keep what you own, buy one comfortable seat, add a rug and lighting, and finish with textiles." },
    ],
    relatedStyles: ["boho", "farmhouse", "warm-minimalist"],
  },
  {
    slug: "warm-minimalist-living-room",
    title: "Warm Minimalist Living Room, Explained Simply",
    heading: "Warm minimalist living room, explained simply",
    description: "Warm minimalist living room ideas made simple. Colours, textures, furniture choices and budget tips, plus a free preview from your own room photo.",
    keywords: ["warm minimalist living room", "warm minimalism", "cosy minimalist home", "AI interior design"],
    img: img("photo-1598928506311-c55ded91a20c"),
    imgAlt: "Warm minimalist living room with cream seating, warm wood and soft textiles",
    lede: "Warm minimalism keeps the calm of a minimalist room and removes the cold feeling. Here is how to get the balance right.",
    sections: [
      {
        heading: "Start with a quiet base",
        paragraphs: [
          "A light sofa, a natural rug and pale curtains give the room its calm. Warm white and cream work better than stark white, which can feel clinical under evening light.",
          "Keep large pieces simple in shape. When the base is quiet, every texture you add has more effect.",
        ],
      },
      {
        heading: "Add warmth through texture, not pattern",
        paragraphs: [
          "A woven throw, a wooden side table and a lamp with a warm shade do more than a busy print would. Texture is what separates warm minimalism from a plain room.",
          "Mix materials with intention. Linen, wool look fabric, warm wood and a little ceramic or stone give the eye plenty to enjoy while colours stay calm.",
        ],
        list: ["Woven or knitted throw in cream or oatmeal", "Warm wood side table with rounded edges", "Linen cushions in two related tones", "A ceramic vase with branches or dried stems"],
      },
      {
        heading: "Leave empty space on purpose",
        paragraphs: [
          "A clear surface and an unfilled corner are part of the style. When every shelf is full, the room stops feeling restful.",
          "Choose fewer pieces and let each one be seen. If you are unsure about an object, remove it for a week. Most people do not miss it.",
        ],
      },
      {
        heading: "One deeper tone for contrast",
        paragraphs: [
          "Warm rooms still need contrast. Clay, olive, deep brown or charcoal in a cushion, throw or piece of art stops the palette washing out.",
          "Repeat that deeper tone two or three times in small ways. The room will feel planned without matching everything exactly.",
        ],
      },
      {
        heading: "See it in your own room first",
        paragraphs: [
          "Choose Warm Minimalist in the PictureMyRoom Studio and upload your room photo. You will see your own room in the style, with real pieces matched to the picture and prices shown before you decide.",
          "Your first 2 designs are free with no account. A free account then gives you 1 design a week.",
        ],
      },
    ],
    faqs: [
      { q: "Is warm minimalism different from Scandinavian style?", a: "They are close cousins. Scandinavian style is paler and airier. Warm minimalism uses deeper creams, warmer wood and more texture for a cosier feeling." },
      { q: "What wood tones suit warm minimalist rooms?", a: "Warm oak, walnut and honey tones work well. Very grey or orange wood can fight the calm palette, so test samples in your room light." },
      { q: "Can warm minimalism work with children and pets?", a: "Yes. Choose washable covers in warm neutrals, a rug that hides everyday marks and closed storage for toys. Calm does not have to mean fragile." },
    ],
    relatedStyles: ["warm-minimalist", "scandinavian", "coastal"],
  },
  {
    slug: "choosing-room-colours",
    title: "Choosing Room Colours You Will Still Like Next Year",
    heading: "Choosing colours you will still like next year",
    description: "How to choose living room and bedroom colours that last. Calm bases, accent colour rules, light checks and a free colour preview from your room photo.",
    keywords: ["choosing room colours", "living room colour ideas", "interior colour palette", "room colour visualizer"],
    img: img("photo-1618221195710-dd6b41faaea6"),
    imgAlt: "Living room with a calm colour base and rich accent cushions and rug",
    lede: "Colour regret is expensive when it sits on a sofa. These simple rules help you choose colours that still feel right next year.",
    sections: [
      {
        heading: "Put calm colours on expensive pieces",
        paragraphs: [
          "Large pieces should carry the colours you are sure about. Sofas and rugs are expensive to replace, so calm colours age better there.",
          "Put stronger colour in cushions, art and small objects that are easy to change when your taste moves on. This one rule prevents most colour mistakes.",
        ],
      },
      {
        heading: "Check colour in morning and evening light",
        paragraphs: [
          "Look at your room in morning and evening light before you commit. A colour that feels soft at noon can turn grey at night under warm bulbs.",
          "Your photo in PictureMyRoom is a useful first check. A fabric sample at home, seen at different times of day, is the final one.",
        ],
      },
      {
        heading: "Repeat one colour three times",
        paragraphs: [
          "Repeat one colour three times in small ways. A cushion, a book cover and a vase in a related tone make the room feel planned without matching everything exactly.",
          "Related is better than identical. Slight variation in tone and texture looks natural and forgiving.",
        ],
        list: ["One accent colour, repeated three times", "One metal finish, repeated in lamps and frames", "One wood tone family across furniture", "Plants count as a colour too"],
      },
      {
        heading: "Mind the undertone",
        paragraphs: [
          "Neutrals have undertones. Warm neutrals lean cream, clay or beige. Cool neutrals lean grey or blue. Mixing them carelessly is why some rooms feel slightly off.",
          "Pick one family and stay in it for walls, sofa and rug. Accents can then be warmer or cooler on purpose.",
        ],
      },
      {
        heading: "Preview the palette in your room",
        paragraphs: [
          "Upload your room photo to PictureMyRoom and try styles with different palettes. Seeing colour in your real light and layout beats guessing from a shop display.",
          "Tell the Studio colours you love and colours to avoid. Your first 2 designs are free with no account.",
        ],
      },
    ],
    faqs: [
      { q: "What is the safest sofa colour?", a: "Warm cream, oatmeal, soft grey or a muted tone you already live with happily. Add colour around it in pieces that are cheap to change." },
      { q: "How many colours should a living room have?", a: "A calm base, one main accent and one supporting tone is plenty for most rooms. Texture adds interest without adding colours." },
      { q: "Can I preview room colours from a photo?", a: "Yes. PictureMyRoom redesigns your room from your photo in the style and colours you choose, with real furniture matched to the design." },
    ],
    relatedStyles: ["south-asian", "modern", "mid-century-modern"],
  },
];

export function guideBySlug(slug: string) {
  return GUIDES.find((g) => g.slug === slug);
}
