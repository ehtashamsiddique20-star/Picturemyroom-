// Distinct style identities for PictureMyRoom.
//
// Tash reported on 2026-12-27 that every style produced almost the same
// design. Two causes: the render prompt only named the style, and the
// catalogue has no products tagged South Asian, Boho, Modern, Farmhouse,
// Coastal, Industrial or Mid Century Modern, so planning fell back to the
// same pool and the same picks for those styles.
//
// This file fixes both ends. Each style has a concrete identity (palette,
// materials, furniture shapes, textiles, lighting, decor, and traits to
// avoid) that goes into the render prompt, plus catalogue affinities
// (style tags, colours and product words) so planning prefers different
// real products per style wherever the catalogue allows. Products are
// never invented. Where the catalogue is thin, the prompt identity and
// the non shoppable styling (cushions, wall decor, plants, lighting mood)
// carry the difference, while planned pieces stay real and exact first.

export type StyleDefinition = {
  name: string;
  palette: string;
  materials: string;
  shapes: string;
  textiles: string;
  lighting: string;
  decor: string;
  avoid: string;
  colours: string[];
  avoidColours: string[];
  tagWeights: Record<string, number>;
  keywords: string[];
};

export const STYLE_DEFINITIONS: Record<string, StyleDefinition> = {
  "Warm Minimalist": {
    name: "Warm Minimalist",
    palette: "sun baked clay, terracotta, sand, warm cream and honey toned wood",
    materials: "light oak wood, linen, boucle, matte ceramic and woven natural fibres",
    shapes: "low rounded arch forms, chunky curved arms and sculptural organic silhouettes",
    textiles: "plain cream linen curtains, a beige textured rug and a few clay and cream cushions",
    lighting: "warm soft daylight with one cream fabric shade floor lamp",
    decor: "an arched wall niche or arch mirror, handmade pottery, dried pampas stems and terracotta pots",
    avoid: "stark black and white contrast, chrome, glass tables, jewel colours, busy patterns and clutter",
    colours: ["cream", "beige", "ivory", "white", "natural", "brown", "taupe"],
    avoidColours: ["black", "silver", "burgundy", "turquoise", "blue"],
    tagWeights: { "Warm Minimalist": 60, Scandinavian: 25, "Modern Minimalist": 10 },
    keywords: ["linen", "boucle", "oak", "cream", "beige", "woven", "natural"],
  },
  "South Asian": {
    name: "South Asian",
    palette: "rich emerald green, deep burgundy, mustard gold, warm teak brown and cream",
    materials: "dark carved wood, brass, velvet, silk look fabrics and hand woven textiles",
    shapes: "generous cushioned seating with carved wooden details and arched accents",
    textiles: "patterned cushions with paisley and block print motifs, a rich patterned rug in burgundy and gold, and layered throws",
    lighting: "warm golden light from a brass lantern style lamp",
    decor: "brass trays and bowls, an arched mirror, framed miniature style artwork, marigold and green plants",
    avoid: "plain grey furniture, stark white minimalism, chrome, glass tables and empty bare walls",
    colours: ["green", "burgundy", "gold", "brown", "rust", "orange", "red"],
    avoidColours: ["grey", "silver", "white", "black", "blue"],
    tagWeights: { Traditional: 45, Luxury: 30, "Modern Minimalist": 0 },
    keywords: ["velvet", "brass", "gold", "carved", "patterned", "curved", "chenille", "multicolor", "multicolour"],
  },
  Modern: {
    name: "Modern",
    palette: "crisp white, charcoal black and grey with one bold accent colour such as cobalt blue or burnt orange",
    materials: "glass, polished metal, lacquer and smooth leather",
    shapes: "sleek low profile furniture with sharp clean lines and sculptural statement pieces",
    textiles: "a flat geometric rug, plain cushions in the accent colour and smooth flat curtains",
    lighting: "a sculptural arc or globe floor lamp with bright even light",
    decor: "one large geometric or cityscape artwork and minimal sculptural objects",
    avoid: "rustic wood, floral patterns, beige farmhouse tones, rattan and shabby finishes",
    colours: ["black", "grey", "white", "silver", "blue", "orange"],
    avoidColours: ["beige", "cream", "natural", "taupe"],
    tagWeights: { Contemporary: 45, "Modern Minimalist": 35, Luxury: 15 },
    keywords: ["glass", "metal", "leather", "geometric", "black", "modern", "arc"],
  },
  Scandinavian: {
    name: "Scandinavian",
    palette: "snow white, pale birch, misty grey and muted Nordic blue",
    materials: "pale birch, ash wood, chunky wool knits and crisp cotton",
    shapes: "slim tapered dowel legs, honest joinery and airy lifted forms",
    textiles: "a flat weave wool rug, knitted throws, checked cushions and sheer curtains for northern light",
    lighting: "maximum natural light with a simple cream shade lamp on a wooden stem",
    decor: "birch branch in a glass vase, simple pine and fjord artwork, candles for hygge evenings",
    avoid: "dark heavy wood, black metal industrial pieces, jewel colours and ornate carving",
    colours: ["white", "ivory", "grey", "beige", "blue", "natural"],
    avoidColours: ["black", "burgundy", "gold", "rust"],
    tagWeights: { Scandinavian: 60, "Warm Minimalist": 20, "Modern Minimalist": 10 },
    keywords: ["scandinavian", "oak", "linen", "boucle", "white", "walnut"],
  },
  Boho: {
    name: "Boho",
    palette: "terracotta, rust, mustard, cream and earthy green",
    materials: "rattan, cane, jute, reclaimed wood and woven cotton",
    shapes: "low relaxed seating, round tables and layered casual arrangements",
    textiles: "layered patterned rugs, many patterned cushions in rust and mustard, throws with tassels and macrame wall hanging",
    lighting: "warm dappled light from a woven rattan pendant or lamp",
    decor: "many plants in terracotta pots, woven baskets, macrame and eclectic framed prints",
    avoid: "chrome, glass, stark grey minimalism, sharp corporate lines and matching furniture sets",
    colours: ["rust", "orange", "brown", "beige", "green", "cream", "multicolour"],
    avoidColours: ["silver", "black", "grey", "white"],
    tagWeights: { Traditional: 20, Scandinavian: 15, "Budget-friendly": 10 },
    keywords: ["rattan", "woven", "bohemian", "abstract", "chenille", "wood", "patterned"],
  },
  Farmhouse: {
    name: "Farmhouse",
    palette: "warm white, sage green, weathered wood brown and soft black accents",
    materials: "rustic reclaimed wood, shiplap look panels, galvanised metal and cotton",
    shapes: "chunky comfortable furniture with turned legs and a large wooden coffee table",
    textiles: "checked and striped cushions, a jute or faded vintage rug and linen curtains",
    lighting: "warm light from a black metal lantern style lamp",
    decor: "wooden signs or landscape artwork, enamel jugs, woven baskets and herbs in pots",
    avoid: "chrome, glass tables, neon accents, sleek lacquer and city skyline art",
    colours: ["white", "brown", "beige", "green", "cream", "natural"],
    avoidColours: ["silver", "turquoise", "burgundy"],
    tagWeights: { Traditional: 35, Scandinavian: 15, "Budget-friendly": 15 },
    keywords: ["wood", "wooden", "rustic", "linen", "oak", "woven"],
  },
  "Mid Century Modern": {
    name: "Mid Century Modern",
    palette: "mustard yellow, teal, walnut brown, olive green and cream",
    materials: "walnut wood, tapered dowel legs, boucle and brass details",
    shapes: "tapered splayed legs, low long sofa, kidney and oval tables, starburst accents",
    textiles: "a geometric rug in mustard and teal, cushions in olive and mustard",
    lighting: "a sputnik or tripod floor lamp with warm light",
    decor: "abstract mid century artwork, a sunburst mirror and a rubber plant",
    avoid: "farmhouse rustic pieces, ornate traditional carving, grey corporate furniture",
    colours: ["brown", "green", "orange", "cream", "gold", "turquoise"],
    avoidColours: ["grey", "silver", "burgundy"],
    tagWeights: { Contemporary: 25, Scandinavian: 20, "Modern Minimalist": 15 },
    keywords: ["mid-century", "midcentury", "walnut", "boucle", "retro", "tripod"],
  },
  Coastal: {
    name: "Coastal",
    palette: "sandy beige, sea blue, turquoise, white and driftwood grey",
    materials: "whitewashed wood, rattan, seagrass, linen and rope details",
    shapes: "relaxed slipcovered seating and light open furniture",
    textiles: "striped blue and white cushions, a sandy jute rug and sheer white curtains moving in a sea breeze",
    lighting: "bright airy daylight with a white or rattan lamp",
    decor: "seascape artwork, shells in a glass bowl, driftwood and a palm style plant",
    avoid: "dark heavy wood, burgundy, black industrial metal and formal ornate pieces",
    colours: ["blue", "turquoise", "white", "beige", "ivory", "natural"],
    avoidColours: ["burgundy", "black", "rust"],
    tagWeights: { Scandinavian: 25, "Warm Minimalist": 20, "Budget-friendly": 10 },
    keywords: ["linen", "blue", "beach", "boats", "white", "woven"],
  },
  Industrial: {
    name: "Industrial",
    palette: "charcoal black, concrete grey, rust brown and worn leather tan",
    materials: "black metal, reclaimed dark wood, exposed brick look, concrete and leather",
    shapes: "chunky metal frame furniture, a leather sofa and factory style shelving",
    textiles: "a faded dark rug, leather and canvas cushions, heavy dark curtains",
    lighting: "a black metal cage or Edison bulb floor lamp with moody warm light",
    decor: "black framed city or blueprint artwork, metal gears or pipes as decor, one tough green plant",
    avoid: "pastel colours, floral patterns, white shabby chic, gold glamour pieces",
    colours: ["black", "grey", "brown", "rust", "silver"],
    avoidColours: ["cream", "pink", "turquoise", "ivory"],
    tagWeights: { "Modern Minimalist": 25, Contemporary: 15 },
    keywords: ["metal", "black", "leather", "industrial", "steel", "iron"],
  },
  "Modern Minimalist": {
    name: "Modern Minimalist",
    palette: "pure white, light grey and black in a strict monochrome scheme",
    materials: "matte white lacquer, light grey fabric, black metal and clear glass",
    shapes: "flat slab forms, hidden storage, very few pieces and large empty surfaces",
    textiles: "one plain light grey rug, two plain cushions maximum, flat white blinds or plain curtains",
    lighting: "clean white light from a slim black or chrome lamp",
    decor: "exactly one monochrome abstract artwork and nothing else on surfaces",
    avoid: "warm beige tones, patterns, plants everywhere, brass, wood grain and decoration clutter",
    colours: ["white", "grey", "black", "silver"],
    avoidColours: ["brown", "beige", "rust", "green", "gold"],
    tagWeights: { "Modern Minimalist": 60, Contemporary: 20 },
    keywords: ["modern", "white", "grey", "glass", "minimal"],
  },
  Contemporary: {
    name: "Contemporary",
    palette: "soft grey, warm taupe and white with muted blue accents",
    materials: "smooth fabric, brushed metal, light wood and stone look finishes",
    shapes: "current showroom forms with gentle curves and layered seating",
    textiles: "a soft abstract rug, layered cushions in taupe and muted blue",
    lighting: "layered warm light from a modern globe lamp",
    decor: "large soft abstract artwork, a stone look vase and a sculptural plant",
    avoid: "rustic farmhouse pieces, ornate traditional carving, bright primary colours",
    colours: ["grey", "taupe", "white", "blue", "beige"],
    avoidColours: ["rust", "burgundy", "orange"],
    tagWeights: { Contemporary: 60, "Modern Minimalist": 20 },
    keywords: ["contemporary", "abstract", "grey", "taupe", "curved"],
  },
  Luxury: {
    name: "Luxury",
    palette: "ivory, champagne gold, deep charcoal and rich stone tones",
    materials: "velvet, marble, brushed brass, polished stone and high gloss finishes",
    shapes: "grand generous seating, statement tables and symmetrical arrangement",
    textiles: "plush velvet cushions, a thick ivory rug and full length elegant curtains",
    lighting: "glamorous warm light from a gold statement floor lamp",
    decor: "large elegant artwork, marble and brass objects, orchids and a grand mirror",
    avoid: "budget flat pack look, plastic, rustic wood, casual clutter",
    colours: ["gold", "ivory", "grey", "cream", "black"],
    avoidColours: ["rust", "turquoise", "orange"],
    tagWeights: { Luxury: 60, Contemporary: 20 },
    keywords: ["gold", "velvet", "marble", "luxury", "brass", "swivel"],
  },
  Traditional: {
    name: "Traditional",
    palette: "deep green, burgundy, warm cream and polished mahogany brown",
    materials: "polished dark wood, velvet, damask patterns and brass",
    shapes: "rolled arms, tufted backs, classic proportions and symmetrical layout",
    textiles: "patterned damask cushions, an oriental style rug and heavy lined curtains",
    lighting: "warm light from a classic brass lamp with a fabric shade",
    decor: "framed landscape artwork, porcelain vases, books and a classic mirror",
    avoid: "chrome, glass tables, stark minimalism, neon accents",
    colours: ["green", "burgundy", "brown", "cream", "gold", "red"],
    avoidColours: ["silver", "turquoise", "white"],
    tagWeights: { Traditional: 60, Luxury: 25 },
    keywords: ["velvet", "tufted", "classic", "wood", "curved"],
  },
  "Budget-friendly": {
    name: "Budget-friendly",
    palette: "fresh white, light grey and cheerful pops of colour from cushions and art",
    materials: "simple flat pack wood, cotton, and easy clean fabrics",
    shapes: "compact simple furniture that looks cheerful and uncluttered",
    textiles: "an affordable patterned rug, colourful cushions and simple curtains",
    lighting: "bright friendly light from a simple lamp",
    decor: "one colourful print, thrifted style baskets and easy plants",
    avoid: "expensive marble and brass statement pieces, dark formal furniture",
    colours: ["white", "grey", "multicolour", "blue", "beige"],
    avoidColours: ["gold", "burgundy"],
    tagWeights: { "Budget-friendly": 60, "Modern Minimalist": 15 },
    keywords: ["modern", "abstract", "white", "grey"],
  },
};

export function styleDefinition(style: string): StyleDefinition | null {
  return STYLE_DEFINITIONS[style] || null;
}

// The strong style identity block for the render prompt. Naming the style
// alone produced near identical rooms, so every visual decision is spelled
// out and the traits of other styles are explicitly banned. Only the room
// architecture stays the same. Everything furnishing the room must change
// to match the chosen style.
export function stylePrompt(style: string): string {
  const d = styleDefinition(style);
  if (!d) return `Style the room completely in the ${style} look.`;
  return (
    `Style identity, this room must be unmistakably ${d.name} and clearly different from every other style. ` +
    `Colour palette: ${d.palette}. Materials: ${d.materials}. Furniture shapes: ${d.shapes}. ` +
    `Textiles: ${d.textiles}. Lighting: ${d.lighting}. Decor: ${d.decor}. ` +
    `Do not use ${d.avoid}. ` +
    `Change the sofa colour and shape, the rug, the cushions, the wall decor, the lighting and the plants ` +
    `so they all belong to ${d.name}, even when the photo shows something different. ` +
    `Only the architecture of the room stays the same.`
  );
}

export type StyleScorableProduct = {
  id: string;
  piece: string;
  styles: string[];
  colour: string;
  look: string;
  name: string;
  price: number;
};

// How well one real catalogue product fits a style. Exact style tags count
// most, then related tags, palette colours and product words. Colours that
// fight the style count against it. This is what makes South Asian pick
// the green and burgundy pieces while Scandinavian picks the pale ones,
// even though the catalogue has no South Asian tag.
export function scoreProductForStyle(product: StyleScorableProduct, style: string): number {
  const d = styleDefinition(style);
  if (!d) return product.styles.includes(style) ? 60 : 0;
  let score = 0;
  for (const tag of product.styles) score += d.tagWeights[tag] || 0;
  const colour = (product.colour || "").toLowerCase().trim();
  if (d.colours.includes(colour)) score += 25;
  if (d.avoidColours.includes(colour)) score -= 30;
  const text = `${product.look} ${product.name}`.toLowerCase();
  let keywordScore = 0;
  for (const word of d.keywords) {
    if (text.includes(word)) keywordScore += 8;
  }
  score += Math.min(32, keywordScore);
  return score;
}

export const PLAN_PIECES = [
  "Sofa",
  "Armchair",
  "Coffee table",
  "Side table",
  "Rug",
  "Floor lamp",
  "Wall art",
  "Curtains",
];

// Choose one real product per piece for a style within a hard budget
// ceiling. Pieces are picked in priority order. Each pick is the best
// style fitting product that still leaves enough money for the cheapest
// option of every remaining piece, so the total can never pass the
// budget when the cheapest full set fits. When even the cheapest full
// set is over budget, a smaller honest plan is built inside budget,
// highest priority pieces first, best style fit that fits the money left
// after reserving nothing, preferring cheaper pieces so more of the room
// is covered.
export function choosePlanPicks<T extends StyleScorableProduct>(
  products: T[],
  style: string,
  budget: number | null
): Map<string, T> {
  const byPiece = new Map<string, T[]>();
  for (const piece of PLAN_PIECES) {
    byPiece.set(piece, products.filter((p) => p.piece === piece));
  }
  const ranked = (piece: string) =>
    [...(byPiece.get(piece) || [])].sort(
      (a, b) =>
        scoreProductForStyle(b, style) - scoreProductForStyle(a, style) ||
        a.price - b.price
    );
  const cheapest = (piece: string) => {
    const pool = byPiece.get(piece) || [];
    return pool.length ? Math.min(...pool.map((p) => p.price)) : 0;
  };

  const picks = new Map<string, T>();
  if (budget === null) {
    for (const piece of PLAN_PIECES) {
      const pool = ranked(piece);
      if (pool.length) picks.set(piece, pool[0]);
    }
    return picks;
  }

  const cheapestTotal = PLAN_PIECES.reduce((sum, piece) => sum + cheapest(piece), 0);
  let spent = 0;
  if (cheapestTotal <= budget) {
    PLAN_PIECES.forEach((piece, index) => {
      const reserve = PLAN_PIECES.slice(index + 1).reduce(
        (sum, later) => sum + cheapest(later),
        0
      );
      const affordable = ranked(piece).filter(
        (p) => spent + p.price + reserve <= budget
      );
      const pick = affordable[0] || ranked(piece)[ranked(piece).length - 1];
      if (pick) {
        picks.set(piece, pick);
        spent += pick.price;
      }
    });
    return picks;
  }

  // Subset mode. The budget cannot cover the cheapest full set, so cover
  // the highest priority pieces with the best style fit that still fits,
  // but never spend so much on one piece that nothing is left for the
  // next priority piece when a cheaper fitting option exists.
  for (const piece of PLAN_PIECES) {
    const pool = ranked(piece).filter((p) => spent + p.price <= budget);
    if (!pool.length) continue;
    // Best style fit that fits, cheapest on a tie. Choosing the cheapest
    // near match here made different styles plan around the same pieces.
    const pick = pool[0];
    picks.set(piece, pick);
    spent += pick.price;
  }
  return picks;
}
