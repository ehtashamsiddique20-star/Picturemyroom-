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
    avoidColours: ["black", "silver", "burgundy", "turquoise", "blue", "green"],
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
    tagWeights: { "South Asian": 60, Traditional: 45, Luxury: 30, "Modern Minimalist": 0 },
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
    avoidColours: ["beige", "cream", "natural", "taupe", "green"],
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
    avoidColours: ["black", "burgundy", "gold", "rust", "green"],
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
    avoidColours: ["silver", "black", "grey", "white", "gold"],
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
    palette: "ivory, champagne gold, deep charcoal, rich stone tones and jewel toned accents",
    materials: "plush velvet, real marble look stone, brushed brass, crystal, polished stone and high gloss lacquer",
    shapes: "grand generous seating, statement tables and symmetrical arrangement",
    textiles: "plush velvet cushions, a thick ivory rug and full length elegant curtains",
    lighting: "glamorous warm light from a gold statement floor lamp",
    decor: "oversized elegant artwork, marble and brass objects, orchids, a grand arched mirror, layered cushions and hotel suite styling",
    avoid: "budget flat pack look, plastic, rustic wood, casual clutter, plain bare walls, cheap looking fabric and sparse empty corners",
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
    `Style governs only surfaces and loose styling. Exact products outrank style. ` +
    `Only the architecture of the room stays the same.`
  );
}

// Wall, floor and window treatment for every style. Tash found designs
// too basic because only furniture changed. A real redesign changes the
// surfaces too, while the architecture itself stays exactly where it is.
const SURFACES: Record<string, { walls: string; floor: string; curtains: string; ceiling: string }> = {
  "Warm Minimalist": { walls: "warm cream limewash walls with one soft clay arch shape painted behind the main furniture", floor: "pale honey oak floorboards with a beige textured rug", curtains: "full length plain cream linen curtains", ceiling: "warm white ceiling with a soft clay pendant" },
  "South Asian": { walls: "warm cream walls with a deep emerald or burgundy feature wall, arched niches and framed miniature style art", floor: "rich teak toned wood floor with a burgundy and gold patterned rug", curtains: "full length cream curtains with a gold and burgundy border", ceiling: "warm cream ceiling with a brass lantern pendant" },
  Modern: { walls: "crisp white walls with one charcoal panelled feature wall and a bold accent artwork", floor: "pale polished concrete or light grey wood floor with a flat geometric rug", curtains: "smooth flat charcoal or white curtains in clean folds", ceiling: "white ceiling with a sculptural modern pendant" },
  Scandinavian: { walls: "snow white walls with pale birch slat panelling on one wall", floor: "pale birch wood floor with a flat weave wool rug", curtains: "sheer white curtains that keep the northern light", ceiling: "white ceiling with a simple pale wood pendant" },
  Boho: { walls: "warm terracotta or cream walls with macrame, woven wall baskets and layered prints", floor: "warm worn wood floor with layered patterned rugs", curtains: "natural cotton curtains with tassels", ceiling: "cream ceiling with a woven rattan pendant" },
  Farmhouse: { walls: "warm white shiplap look panelling with sage green accents", floor: "weathered wide plank wood floor with a jute or faded vintage rug", curtains: "natural linen curtains in soft folds", ceiling: "warm white ceiling with a black metal lantern pendant" },
  "Mid Century Modern": { walls: "cream walls with a walnut slat feature wall and abstract art", floor: "warm walnut toned wood floor with a mustard and teal geometric rug", curtains: "mustard or teal curtains in clean folds", ceiling: "cream ceiling with a sputnik style pendant" },
  Coastal: { walls: "sandy white walls with whitewashed wood panelling and seascape art", floor: "whitewashed wood floor with a sandy jute rug", curtains: "sheer white linen curtains moving in a sea breeze", ceiling: "white ceiling with a rattan pendant" },
  Industrial: { walls: "exposed brick look or concrete grey walls with black framed art", floor: "dark worn wood or concrete floor with a faded dark rug", curtains: "heavy charcoal curtains", ceiling: "dark ceiling detail with black metal Edison pendants" },
  "Modern Minimalist": { walls: "pure white flat walls with one monochrome artwork and no decoration clutter", floor: "pale matte floor with one plain light grey rug", curtains: "flat white blinds or plain white curtains", ceiling: "plain white ceiling with a slim black pendant" },
  Contemporary: { walls: "soft warm grey walls with gentle panel moulding and large abstract art", floor: "light oak floor with a soft abstract rug", curtains: "taupe curtains in elegant folds", ceiling: "warm white ceiling with a modern globe pendant" },
  Luxury: { walls: "ivory walls with elegant panel moulding, champagne gold trim, a grand mirror and oversized artwork", floor: "polished stone or rich herringbone wood floor with a thick plush ivory rug", curtains: "full length ivory velvet curtains with gold tiebacks, layered with sheers", ceiling: "detailed ceiling with a crystal and brass chandelier" },
  Traditional: { walls: "deep green or burgundy walls with classic panel moulding and framed landscape art", floor: "polished mahogany toned wood floor with an oriental style rug", curtains: "heavy lined damask curtains with tiebacks", ceiling: "cream ceiling with a classic brass chandelier" },
  "Budget-friendly": { walls: "fresh white walls with one colourful print and cheerful cushions for colour", floor: "light simple wood floor with an affordable patterned rug", curtains: "simple white or colourful curtains", ceiling: "white ceiling with a simple friendly pendant" },
};

export function surfacePrompt(style: string): string {
  const surface = SURFACES[style];
  if (!surface) return "Change the wall colour, floor finish and curtains to match the chosen style.";
  return (
    `Transform the surfaces, not only the furniture. Walls: ${surface.walls}. ` +
    `Floor: ${surface.floor}. Window treatment: ${surface.curtains}. ` +
    `Ceiling where visible: ${surface.ceiling}. ` +
    `The walls, windows, doors and camera angle stay in the same place. Only their colour, finish and dressing change. ` +
    `Surface styling must never recolour, reshape or replace a referenced or named exact product, including an exact rug or curtains.`
  );
}

// Pieces that belong in each room type. A bedroom must never plan a sofa
// and coffee table set. The catalogue has no bed yet, so bedroom shopping
// pieces are the real pieces around the bed, and the bed itself is styled
// in the picture without pretending a catalogue product exists for it.
export function roomPieces(roomType: string): string[] {
  const room = (roomType || "").toLowerCase();
  if (room.includes("bedroom") || room.includes("kids")) {
    return ["Side table", "Rug", "Floor lamp", "Wall art", "Curtains", "Armchair"];
  }
  if (room.includes("dining")) {
    return ["Side table", "Rug", "Floor lamp", "Wall art", "Curtains", "Armchair"];
  }
  if (room.includes("office")) {
    return ["Armchair", "Side table", "Rug", "Floor lamp", "Wall art", "Curtains"];
  }
  if (room.includes("kitchen")) {
    return ["Side table", "Rug", "Floor lamp", "Wall art", "Curtains"];
  }
  return [...PLAN_PIECES];
}

export function roomPrompt(roomType: string, style: string): string {
  const room = (roomType || "Living room").toLowerCase();
  if (room.includes("bedroom") || room.includes("kids")) {
    return (
      `This is a bedroom. The hero is a beautifully made bed with a ${style} headboard, layered bedding, ` +
      `plump pillows, a throw and cushions in the style palette. Add bedside tables with lamps where space allows, ` +
      `a rug under or beside the bed, curtains, wall art above the headboard and a reading chair only if the room has space. ` +
      `Do not put a living room sofa set or coffee table in this bedroom.`
    );
  }
  if (room.includes("dining")) {
    return `This is a dining room. The hero is a dining table with chairs in the ${style} look, a rug under the table, a pendant or lamp, curtains and wall art. Do not turn it into a living room.`;
  }
  if (room.includes("kitchen")) {
    return `This is a kitchen. Keep the kitchen layout and change cabinet colour, handles, backsplash, lighting, curtains and decor in the ${style} look. Do not add a sofa set.`;
  }
  if (room.includes("office")) {
    return `This is a home office. The hero is a desk and chair in the ${style} look, with a rug, lamp, curtains, wall art and tidy storage. Do not turn it into a living room.`;
  }
  return `This is a living room. Arrange the seating for conversation around the rug and tables, with lighting, curtains, wall art and plants finishing every corner.`;
}

export function budgetPrompt(budget: number | null, currency: string): string {
  if (!budget || !Number.isFinite(budget)) return "";
  if (budget >= 4000) {
    return `Budget tier: ${budget} ${currency} is a generous budget. Show richer materials, a statement piece, layered textiles, larger artwork and a finished designer look. Every surface should look considered and expensive.`;
  }
  if (budget >= 2000) {
    return `Budget tier: ${budget} ${currency} is a comfortable budget. Show quality materials, layered cushions and throws, good lighting and a clearly finished room, not a basic empty one.`;
  }
  if (budget >= 1000) {
    return `Budget tier: ${budget} ${currency} is a careful budget. Keep pieces simple and smart, but still style the walls, curtains, rug, cushions and lighting so the room feels complete.`;
  }
  return `Budget tier: ${budget} ${currency} is a tight budget. Keep pieces simple and affordable looking, use colour and textiles for impact, and still finish the walls, curtains and lighting. Never make it look bare or unfinished.`;
}

export function transformationPrompt(
  style: string,
  roomType: string,
  budget: number | null,
  currency: string
): string {
  return [surfacePrompt(style), roomPrompt(roomType, style), budgetPrompt(budget, currency)]
    .filter(Boolean)
    .join(" ");
}

export type StyleScorableProduct = {
  id: string;
  piece: string;
  styles: string[];
  colour: string;
  look: string;
  name: string;
  price: number;
  available?: boolean;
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

export type ProductClaim = "exact" | "closest";

export type StyleCompatibility = {
  score: number;
  compatible: boolean;
  claim: ProductClaim;
  reasons: string[];
};

const STYLE_CONFLICT_WORDS: Record<string, string[]> = {
  Coastal: ["modern accent", "grey modern", "gray modern", "stainless steel", "black glass", "burgundy", "formal ornate"],
  Boho: ["stainless steel", "black glass", "chrome"],
  Farmhouse: ["stainless steel", "black glass", "chrome", "lacquer"],
  Industrial: ["boucle", "pastel", "floral", "gold glamour"],
  "South Asian": ["plain grey", "plain gray", "stainless steel", "black glass"],
  Scandinavian: ["burgundy", "ornate", "black glass"],
  "Warm Minimalist": ["stainless steel", "black glass", "burgundy"],
  Modern: ["rattan", "rustic", "floral", "shabby"],
  "Mid Century Modern": ["rustic", "ornate", "corporate"],
};

// Exact is a claim about identity, not a reward for being the cheapest
// product in a category. A product may only be planned and labelled exact
// when it has positive evidence for the chosen style and no direct style
// conflict. Otherwise it can still be shown, but only as an honest closest
// real match. Tash Coastal test, 2026-12-31: a grey modern armchair and a
// round slatted table were labelled exact while the picture showed wicker
// striped seating and a rectangular wood table.
export function assessStyleCompatibility(
  product: StyleScorableProduct,
  style: string
): StyleCompatibility {
  const d = styleDefinition(style);
  const score = scoreProductForStyle(product, style);
  if (!d) {
    const compatible = product.styles.includes(style);
    return { score, compatible, claim: compatible ? "exact" : "closest", reasons: compatible ? ["exact style tag"] : ["no exact style tag"] };
  }
  const colour = (product.colour || "").toLowerCase().trim();
  const text = `${product.look} ${product.name}`.toLowerCase();
  const reasons: string[] = [];
  const exactTag = product.styles.includes(style);
  const relatedWeight = Math.max(0, ...product.styles.map((tag) => d.tagWeights[tag] || 0));
  const paletteColour = d.colours.includes(colour);
  const keyword = d.keywords.some((word) => text.includes(word));
  const avoidColour = d.avoidColours.includes(colour);
  const conflict = (STYLE_CONFLICT_WORDS[style] || []).find((word) => text.includes(word));
  if (exactTag) reasons.push("exact style tag");
  if (relatedWeight >= 20) reasons.push("related style tag");
  if (paletteColour) reasons.push("palette colour");
  if (keyword) reasons.push("style material or form word");
  if (avoidColour) reasons.push("colour fights the style");
  if (conflict) reasons.push(`style conflict: ${conflict}`);
  const evidence = exactTag || relatedWeight >= 35 || (relatedWeight >= 20 && (paletteColour || keyword)) || (paletteColour && keyword);
  const compatible = evidence && score >= 45 && !avoidColour && !conflict;
  if (!compatible && !reasons.length) reasons.push("not enough style evidence");
  return { score, compatible, claim: compatible ? "exact" : "closest", reasons };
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
// ceiling. This searches combinations instead of picking greedily piece by
// piece. Greedy picking made styles collapse onto the same cheap pieces
// whenever a sale price changed, which Tash saw as near identical designs.
// The search balances piece coverage against total style fit and can
// never pass the budget. Coverage alone forced every style onto the
// same cheapest set once dead listings were removed, so a lower priority
// piece that fights the style can be left out in favour of a sofa,
// curtain or lamp that truly belongs to that style. Prices are rounded
// up to whole dollars in the search so the real total always stays
// inside the ceiling.
export type PlannedProduct<T extends StyleScorableProduct> = T & {
  claim: ProductClaim;
  styleScore: number;
  styleCompatible: boolean;
};

export function choosePlanPicks<T extends StyleScorableProduct>(
  products: T[],
  style: string,
  budget: number | null,
  roomType: string = "Living room"
): Map<string, PlannedProduct<T>> {
  const pieces = roomPieces(roomType);
  const byPiece = new Map<string, T[]>();
  for (const piece of pieces) {
    // Dead, discontinued and out of stock products are never planned.
    byPiece.set(
      piece,
      products.filter((p) => p.piece === piece && p.available !== false)
    );
  }
  const ranked = (piece: string) =>
    [...(byPiece.get(piece) || [])].sort(
      (a, b) =>
        scoreProductForStyle(b, style) - scoreProductForStyle(a, style) ||
        a.price - b.price ||
        a.id.localeCompare(b.id)
    );

  const annotate = (product: T): PlannedProduct<T> => {
    const assessment = assessStyleCompatibility(product, style);
    return {
      ...product,
      claim: assessment.claim,
      styleScore: assessment.score,
      styleCompatible: assessment.compatible,
    };
  };
  const picks = new Map<string, PlannedProduct<T>>();
  if (budget === null || budget > 20000) {
    let spent = 0;
    for (const piece of pieces) {
      const pool = ranked(piece).filter(
        (p) => budget === null || spent + p.price <= budget
      );
      if (pool.length) {
        picks.set(piece, annotate(pool[0]));
        spent += pool[0].price;
      }
    }
    return picks;
  }

  // Candidate pool per piece: best style fits plus the cheapest options,
  // so a tight budget can still cover every piece.
  const pools = pieces.map((piece) => {
    const all = ranked(piece);
    const keep = new Map<string, T>();
    for (const p of all.slice(0, 5)) keep.set(p.id, p);
    for (const p of [...all].sort((a, b) => a.price - b.price).slice(0, 3)) {
      keep.set(p.id, p);
    }
    return Array.from(keep.values());
  });

  const cap = Math.floor(budget);
  type State = { value: number; picks: Map<string, PlannedProduct<T>> };
  let states = new Map<number, State>([[0, { value: 0, picks: new Map() }]]);
  const PIECE_PRIORITY: Record<string, number> = {
    Sofa: 200,
    Armchair: 130,
    "Coffee table": 320,
    "Side table": 90,
    Rug: 115,
    "Floor lamp": 90,
    "Wall art": 80,
    Curtains: 85,
  };
  pieces.forEach((piece, index) => {
    const priorityBonus = PIECE_PRIORITY[piece] ?? 50;
    const next = new Map<number, State>();
    const offer = (cost: number, state: State) => {
      const existing = next.get(cost);
      if (!existing || state.value > existing.value) next.set(cost, state);
    };
    states.forEach((state, cost) => {
      offer(cost, state);
      for (const product of pools[index]) {
        const nextCost = cost + Math.ceil(product.price);
        if (nextCost > cap) continue;
        const nextPicks = new Map(state.picks);
        const planned = annotate(product);
        nextPicks.set(piece, planned);
        offer(nextCost, {
          // Exact compatible identity is worth far more than merely
          // covering a category with a closest product. This stops a
          // cheap incompatible chair beating a compatible exact chair
          // only because it leaves room for more low value pieces.
          value:
            state.value +
            (planned.claim === "exact" ? priorityBonus + 500 : Math.round(priorityBonus * 0.8)) +
            2 * planned.styleScore,
          picks: nextPicks,
        });
      }
    });
    // Prune dominated states to keep the search small: a state that costs
    // more and is worth no more than a cheaper state can never win.
    const sorted = Array.from(next.entries()).sort((a, b) => a[0] - b[0]);
    states = new Map();
    let bestValue = -Infinity;
    for (const [cost, state] of sorted) {
      if (state.value > bestValue) {
        states.set(cost, state);
        bestValue = state.value;
      }
    }
  });

  const holder: { best: State | null } = { best: null };
  let bestCost = Infinity;
  states.forEach((state, cost) => {
    if (
      !holder.best ||
      state.value > holder.best.value ||
      (state.value === holder.best.value && cost < bestCost)
    ) {
      holder.best = state;
      bestCost = cost;
    }
  });
  return holder.best ? holder.best.picks : picks;
}

// Room geometry lock. Tash found the AI returning a different room.
// This block goes first and last in the render prompt. Finishes may
// change, geometry may not.
export function roomPreservationPrompt(): string {
  return (
    "Edit this exact photo of this exact room. This is the same room, not a new room and not a similar room. " +
    "Keep the identical camera position, camera angle, perspective, framing and room dimensions. " +
    "Keep every wall in the same place with the same length and height. Keep the ceiling, floor outline, " +
    "skirting, beams and any fixed features exactly where they are. " +
    "Keep every window and door in the exact same position, size, shape and count, with the same frames and the same view outside. " +
    "Do not move, resize, add or remove any window or door. Do not add rooms, openings, stairs or extra walls. " +
    "Do not change the room shape, widen it, lengthen it or raise the ceiling. " +
    "Keep the same direction of natural light and the same shadows from the existing windows. " +
    "Only these things may change: the movable furniture, decor, cushions and textiles, " +
    "the wall colour and finish on the existing walls, the floor finish on the existing floor, " +
    "and the curtains hanging on the existing windows. " +
    "A viewer must recognise this as their own room from the same viewpoint, newly furnished."
  );
}
