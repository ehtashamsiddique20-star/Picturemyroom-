// Shared catalogue first logic for hotspot accuracy.
//
// The rule this file protects: a numbered dot belongs to one planned
// catalogue product. Detection only decides where that product sits in the
// picture. It never decides which product the tap opens. Numbers are
// assigned from the planned shopping list first, so the picture dot and
// the list item always carry the same number and the counts match. When
// detection is not trustworthy for a piece, its dot is omitted rather
// than risking a number on the wrong item, and the numbered list item
// clearly says to tap it to shop that piece.

export type CatalogueProduct = {
  id: string;
  piece: string;
  styles: string[];
  name: string;
  brand: string;
  price: number;
  currency: string;
  retailer: string;
  image: string;
  url: string;
  colour: string;
  look: string;
  checked: string;
  available?: boolean;
};

// Confirmed dead, discontinued or out of stock products stay in the
// catalogue record for history, but they must never be planned, drawn
// around or recommended. Only an explicit false removes a product, so
// older records without the field remain usable.
export function isAvailable(product: { available?: boolean }): boolean {
  return product.available !== false;
}

export type PlanPickInput = {
  piece: string;
  productId?: string;
  name?: string;
  look?: string;
  colour?: string;
};

export type DetectionBox = {
  bx: number;
  by: number;
  bw: number;
  bh: number;
};

export type DetectionCandidate = DetectionBox & {
  piece: string;
  productId?: string;
  score: number;
};

// Fixed piece order. Numbers always follow this order, so the sofa is
// never number 6 in one design and number 1 in the next only because its
// detected box happened to be larger.
export const PIECE_ORDER = [
  "Sofa",
  "Armchair",
  "Coffee table",
  "Side table",
  "Rug",
  "Floor lamp",
  "Wall art",
  "Curtains",
];

const GENERIC_PHRASE: Record<string, string> = {
  Sofa: "sofa couch",
  Armchair: "armchair accent chair",
  "Coffee table": "coffee table in front of the sofa",
  "Side table": "small side table beside the sofa",
  Rug: "area rug on the floor",
  "Floor lamp": "tall floor lamp standing on the floor",
  "Wall art": "framed wall art picture hanging on the wall",
  Curtains: "window curtains hanging beside the window",
};

// Material and shape words worth carrying from the product name into the
// render and detection prompts. Only words actually present in the real
// product name or look text are used. Nothing is invented.
const TRAIT_WORDS = [
  "fabric", "linen", "velvet", "leather", "boucle", "wood", "wooden", "oak",
  "walnut", "marble", "glass", "metal", "brass", "gold", "silver", "black",
  "white", "grey", "gray", "beige", "cream", "ivory", "brown", "blue",
  "green", "rust", "round", "oval", "rectangular", "square", "arched",
  "curved", "tufted", "striped", "patterned", "woven", "rattan", "ceramic",
  "tripod", "arc", "framed", "abstract", "floral", "geometric",
];

export function traitsOf(pick: PlanPickInput): string[] {
  const text = `${pick.look || ""} ${pick.name || ""}`.toLowerCase();
  const found = TRAIT_WORDS.filter((w) => new RegExp(`\\b${w}\\b`).test(text));
  const colour = (pick.colour || "").toLowerCase().trim();
  if (colour && colour !== "multicolour" && !found.includes(colour)) found.unshift(colour);
  return Array.from(new Set(found)).slice(0, 5);
}

// Specific detection phrase built from the planned product, for example
// "grey fabric sofa couch". A generic phrase lets the detector settle on
// any similar object. The planned colour and material narrow it to the
// pictured piece that was drawn from this product.
export function detectionPhrase(pick: PlanPickInput): string {
  const generic = GENERIC_PHRASE[pick.piece] || pick.piece.toLowerCase();
  const traits = traitsOf(pick).slice(0, 3).join(" ");
  return traits ? `${traits} ${generic}` : generic;
}

export function genericPhrase(piece: string): string {
  return GENERIC_PHRASE[piece] || piece.toLowerCase();
}

const ALTERNATE_PHRASE: Record<string, string[]> = {
  Sofa: ["couch", "sectional sofa", "loveseat sofa"],
  Armchair: ["accent chair", "lounge chair", "single armchair"],
  "Coffee table": ["low table in front of sofa", "center table", "rectangular coffee table"],
  "Side table": ["end table beside sofa", "small accent table", "bedside side table"],
  Rug: ["carpet rug on floor", "floor rug under furniture", "patterned area rug"],
  "Floor lamp": ["standing lamp", "tall lamp with shade", "lamp on the floor"],
  "Wall art": ["framed picture on wall", "artwork hanging on wall", "canvas print on wall"],
  Curtains: ["curtains on window", "window drapes", "hanging curtain panels"],
};

// Several ways to ask the detector for the same planned piece, most
// specific first. Recall improves because one wording often finds a
// piece another wording misses, while plausibility scoring still rejects
// boxes that cannot be that piece.
export function detectionPhrases(pick: PlanPickInput): string[] {
  const colour = (pick.colour || "").toLowerCase().trim();
  const generic = genericPhrase(pick.piece);
  const phrases = [
    detectionPhrase(pick),
    colour && colour !== "multicolour" ? `${colour} ${generic}` : "",
    generic,
    ...(ALTERNATE_PHRASE[pick.piece] || []),
    colour && colour !== "multicolour"
      ? `${colour} ${pick.piece.toLowerCase()}`
      : pick.piece.toLowerCase(),
  ];
  return Array.from(new Set(phrases.filter(Boolean)));
}

// Placement guidance for the render prompt, so each planned piece is drawn
// once, fully visible, and separated from pieces it could be confused with.
const PLACEMENT: Record<string, string> = {
  Sofa: "Place exactly one sofa as the main seat, fully visible and not cropped by the picture edge.",
  Armchair: "Place exactly one armchair, clearly separate from the sofa, fully visible.",
  "Coffee table": "Place exactly one coffee table in front of the sofa, fully visible.",
  "Side table": "Place exactly one small side table beside the main seat or bed, fully visible.",
  Rug: "Place exactly one area rug flat on the floor under the seating area, with its edges visible.",
  "Floor lamp": "Place exactly one tall floor lamp standing on the floor, with its full height and shade visible.",
  "Wall art": "Hang exactly one framed wall art piece flat on the main wall, fully visible.",
  Curtains: "Hang curtains on the window only, with the full length visible.",
};

export function renderGuidance(pick: PlanPickInput): string {
  const traits = traitsOf(pick).join(", ");
  const look = (pick.look || pick.name || pick.piece).trim();
  const placement = PLACEMENT[pick.piece] || `Show exactly one ${pick.piece.toLowerCase()}, fully visible.`;
  return (
    `The ${pick.piece.toLowerCase()} must be this exact real product and no substitute: ${look}` +
    (traits ? `, in ${traits}` : "") +
    `. Copy its exact colour, shape, proportions, material, legs or base, arms or edges, pattern and distinctive details. ` +
    `Do not redesign it, recolour it, simplify it or replace it with a similar ${pick.piece.toLowerCase()}. ${placement}`
  );
}

// Plausibility rules per piece, in image percentages. A box outside these
// bounds is treated as a wrong object, not as a weak match. Returning a
// score of zero rejects the box and the dot is omitted.
type Rule = {
  minArea: number;
  maxArea: number;
  minW: number;
  maxW: number;
  minH: number;
  maxH: number;
  minAspect: number; // width divided by height
  maxAspect: number;
  centreY: [number, number];
};

const RULES: Record<string, Rule> = {
  Sofa: { minArea: 3, maxArea: 60, minW: 15, maxW: 98, minH: 8, maxH: 75, minAspect: 0.9, maxAspect: 7, centreY: [20, 94] },
  Armchair: { minArea: 1.2, maxArea: 40, minW: 8, maxW: 65, minH: 10, maxH: 80, minAspect: 0.35, maxAspect: 2.6, centreY: [20, 95] },
  "Coffee table": { minArea: 0.6, maxArea: 35, minW: 9, maxW: 75, minH: 4, maxH: 50, minAspect: 0.8, maxAspect: 8, centreY: [35, 98] },
  "Side table": { minArea: 0.25, maxArea: 22, minW: 4, maxW: 45, minH: 6, maxH: 60, minAspect: 0.25, maxAspect: 2.8, centreY: [30, 97] },
  Rug: { minArea: 2.5, maxArea: 70, minW: 20, maxW: 100, minH: 5, maxH: 60, minAspect: 1.0, maxAspect: 14, centreY: [48, 99] },
  "Floor lamp": { minArea: 0.25, maxArea: 26, minW: 2.5, maxW: 40, minH: 15, maxH: 98, minAspect: 0.06, maxAspect: 1.1, centreY: [12, 90] },
  "Wall art": { minArea: 0.4, maxArea: 40, minW: 6, maxW: 75, minH: 6, maxH: 65, minAspect: 0.3, maxAspect: 3.6, centreY: [4, 68] },
  Curtains: { minArea: 1, maxArea: 50, minW: 5, maxW: 75, minH: 20, maxH: 100, minAspect: 0.1, maxAspect: 2.6, centreY: [8, 80] },
};

export function scoreBox(piece: string, box: DetectionBox): number {
  const rule = RULES[piece];
  const { bx, by, bw, bh } = box;
  if (![bx, by, bw, bh].every((v) => Number.isFinite(v))) return 0;
  if (bw <= 0 || bh <= 0 || bx < -2 || by < -2 || bx + bw > 102 || by + bh > 102) return 0;
  if (!rule) return 1;
  const area = (bw * bh) / 100;
  const aspect = bw / bh;
  const centreY = by + bh / 2;
  if (area < rule.minArea || area > rule.maxArea) return 0;
  if (bw < rule.minW || bw > rule.maxW) return 0;
  if (bh < rule.minH || bh > rule.maxH) return 0;
  if (aspect < rule.minAspect || aspect > rule.maxAspect) return 0;
  if (centreY < rule.centreY[0] || centreY > rule.centreY[1]) return 0;
  // Plausible boxes score higher near the middle of the expected size and
  // position ranges. Size alone never wins, which is what let a large
  // wrong object take the number before.
  const mid = (lo: number, hi: number) => (lo + hi) / 2;
  const closeness = (v: number, lo: number, hi: number) =>
    1 - Math.min(1, Math.abs(v - mid(lo, hi)) / Math.max(1, (hi - lo) / 2));
  return (
    2 +
    closeness(area, rule.minArea, Math.min(rule.maxArea, rule.minArea * 6)) +
    closeness(centreY, rule.centreY[0], rule.centreY[1]) +
    closeness(Math.log(aspect), Math.log(rule.minAspect), Math.log(rule.maxAspect))
  );
}

export function bestBox(piece: string, boxes: DetectionBox[]): DetectionCandidate | null {
  let best: DetectionCandidate | null = null;
  for (const box of boxes) {
    const score = scoreBox(piece, box);
    if (score <= 0) continue;
    if (!best || score > best.score) best = { piece, ...box, score };
  }
  return best;
}

function overlapRatio(a: DetectionBox, b: DetectionBox): number {
  const w = Math.max(0, Math.min(a.bx + a.bw, b.bx + b.bw) - Math.max(a.bx, b.bx));
  const h = Math.max(0, Math.min(a.by + a.bh, b.by + b.bh) - Math.max(a.by, b.by));
  const overlap = w * h;
  const smaller = Math.min(a.bw * a.bh, b.bw * b.bh);
  return smaller > 0 ? overlap / smaller : 0;
}

// Pairs that are easy to confuse. When their boxes claim the same object,
// only the stronger detection keeps its dot. The other piece keeps its
// planned number in the list below, with a clear tap to shop note.
const CONFUSABLE: [string, string][] = [
  ["Sofa", "Armchair"],
  ["Coffee table", "Side table"],
  ["Floor lamp", "Wall art"],
  ["Wall art", "Curtains"],
  ["Rug", "Coffee table"],
];

export type Hotspot = {
  n: number;
  piece: string;
  productId?: string;
  x: number;
  y: number;
  bx: number;
  by: number;
  bw: number;
  bh: number;
};

export function selectHotspots(
  candidates: DetectionCandidate[],
  plannedPieces: string[] = []
): Hotspot[] {
  const usable = candidates.filter((c) => c.score > 0);
  // Strongest detection first for conflict resolution only. Numbering is
  // applied afterwards in fixed piece order.
  const byScore = [...usable].sort((a, b) => b.score - a.score);
  const kept: DetectionCandidate[] = [];
  for (const candidate of byScore) {
    if (kept.some((k) => k.piece === candidate.piece)) continue;
    const conflict = kept.some((k) => {
      const centreGap = Math.hypot(
        candidate.bx + candidate.bw / 2 - (k.bx + k.bw / 2),
        candidate.by + candidate.bh / 2 - (k.by + k.bh / 2)
      );
      const sameObject = centreGap < 5 || overlapRatio(candidate, k) > 0.72;
      const confusable = CONFUSABLE.some(
        ([a, b]) =>
          (a === candidate.piece && b === k.piece) || (b === candidate.piece && a === k.piece)
      );
      // A rug under a coffee table and art above a sofa overlap on screen
      // while being different objects, so overlap alone only rejects
      // confusable pairs or near identical centres.
      return centreGap < 4 || (sameObject && confusable);
    });
    if (!conflict) kept.push(candidate);
  }
  const order = (piece: string) => {
    const i = PIECE_ORDER.indexOf(piece);
    return i === -1 ? PIECE_ORDER.length : i;
  };
  // Numbers always follow the fixed piece order, whatever order the
  // plan arrived in. Bedroom and dining plans list pieces in a different
  // order, and numbering dots in plan order made picture numbers differ
  // from the shopping list numbers, which use the fixed order.
  const plannedOrder = plannedPieces.length
    ? Array.from(new Set(plannedPieces)).sort((a, b) => order(a) - order(b))
    : [...kept].sort((a, b) => order(a.piece) - order(b.piece)).map((c) => c.piece);
  const numberFor = (piece: string) => {
    const i = plannedOrder.indexOf(piece);
    return i === -1 ? plannedOrder.length + order(piece) + 1 : i + 1;
  };
  return kept
    .sort((a, b) => numberFor(a.piece) - numberFor(b.piece))
    .slice(0, 8)
    .map((c) => ({
      n: numberFor(c.piece),
      piece: c.piece,
      productId: c.productId,
      x: Math.min(96, Math.max(4, Math.round(c.bx + c.bw / 2))),
      y: Math.min(96, Math.max(4, Math.round(c.by + c.bh / 2))),
      bx: c.bx,
      by: c.by,
      bw: c.bw,
      bh: c.bh,
    }));
}

const COLOUR_HEX: Record<string, string> = {
  white: "#f5f5f2", ivory: "#f5f0e1", cream: "#f3ead8", beige: "#d6c7a8",
  natural: "#cbb694", taupe: "#a08b76", grey: "#8a8a8a", gray: "#8a8a8a",
  charcoal: "#4a4a4a", black: "#1d1d1d", brown: "#7a5230", walnut: "#6b4632",
  blue: "#3a5f8a", navy: "#22304a", turquoise: "#4fb3ac", teal: "#2f7f7a",
  green: "#5f7355", olive: "#7a7d46", yellow: "#e3c565", mustard: "#d9a441",
  orange: "#d97b36", rust: "#b05c38", red: "#a03a32", burgundy: "#6e2434",
  pink: "#e3b7c4", purple: "#7a5f8f", gold: "#c9a227", silver: "#c0c0c0",
  clear: "#e8ecec",
};

function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const m = /^#?([0-9a-f]{6})$/i.exec((hex || "").trim());
  if (!m) return null;
  const n = parseInt(m[1], 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

function colourDistance(aHex: string, bHex: string): number {
  const a = hexToRgb(aHex);
  const b = hexToRgb(bHex);
  if (!a || !b) return Number.POSITIVE_INFINITY;
  return Math.hypot(a.r - b.r, a.g - b.g, a.b - b.b);
}

export type MatchResult = {
  piece: string;
  products: (CatalogueProduct & { matchLabel: string })[];
};

// The planned product is authoritative. When pickId names a real catalogue
// product, that product is first and its own category decides the
// alternatives, even if the caller sent a different piece name. That is
// what guarantees a tapped number opens the same product the design was
// built around. Alternatives stay in the same category and rank by style,
// then colour closeness to the planned product and the pictured item, then
// price closeness to the planned product.
export function rankMatches(
  products: CatalogueProduct[],
  input: { piece?: string; style?: string; colour?: string | null; pickId?: string }
): MatchResult {
  const availableProducts = products.filter(isAvailable);
  const namedPick = input.pickId
    ? products.find((p) => p.id === input.pickId) || null
    : null;
  // An unavailable planned product is never shown as buyable. Its piece
  // still decides the category, and available alternatives are labelled
  // honestly as closest or similar, never as the exact design piece.
  const pick = namedPick && isAvailable(namedPick) ? namedPick : null;
  const piece = namedPick ? namedPick.piece : input.piece || "";
  const wanted = availableProducts.filter((p) => p.piece === piece);
  if (!wanted.length) return { piece, products: [] };

  const pickHex = pick ? COLOUR_HEX[(pick.colour || "").toLowerCase()] : undefined;
  const ranked = wanted
    .filter((p) => !pick || p.id !== pick.id)
    .map((p, i) => {
      const styleRank = input.style && p.styles.includes(input.style) ? 0 : 1;
      const productHex = COLOUR_HEX[(p.colour || "").toLowerCase()];
      let colourScore = Number.POSITIVE_INFINITY;
      if (productHex && pickHex) colourScore = colourDistance(productHex, pickHex);
      if (productHex && input.colour) {
        const pictured = colourDistance(productHex, input.colour);
        colourScore = Number.isFinite(colourScore) ? (colourScore + pictured) / 2 : pictured;
      }
      const priceGap = pick ? Math.abs(Math.log(Math.max(1, p.price) / Math.max(1, pick.price))) : 0;
      const sameColourWord =
        pick && (p.colour || "").toLowerCase() === (pick.colour || "").toLowerCase() ? 0 : 1;
      return { p, i, styleRank, colourScore, priceGap, sameColourWord };
    })
    .sort(
      (a, b) =>
        a.styleRank - b.styleRank ||
        a.sameColourWord - b.sameColourWord ||
        a.colourScore - b.colourScore ||
        a.priceGap - b.priceGap ||
        a.i - b.i
    )
    .map(({ p }) => p);

  const ordered = pick ? [pick, ...ranked] : ranked;
  return {
    piece,
    products: ordered.slice(0, 3).map((p, i) => ({
      ...p,
      matchLabel:
        pick && p.id === pick.id
          ? "The one in your design"
          : pick
            ? "Similar alternative"
            : i === 0
              ? "Closest match"
              : "Similar alternative",
    })),
  };
}
