// Shared catalogue first logic for hotspot accuracy.
//
// The rule this file protects: a numbered dot belongs to one planned
// catalogue product. Detection only decides where that product sits in the
// picture. It never decides which product the tap opens. When detection is
// not trustworthy for a piece, the dot is omitted and the piece stays in
// the shopping list below the picture, so a wrong number is never shown.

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
};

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

// Placement guidance for the render prompt, so each planned piece is drawn
// once, fully visible, and separated from pieces it could be confused with.
const PLACEMENT: Record<string, string> = {
  Sofa: "Place exactly one sofa as the main seat, fully visible and not cropped by the picture edge.",
  Armchair: "Place exactly one armchair, clearly separate from the sofa, fully visible.",
  "Coffee table": "Place exactly one coffee table in front of the sofa, fully visible.",
  "Side table": "Place exactly one small side table beside the sofa or armchair, fully visible.",
  Rug: "Place exactly one area rug flat on the floor under the seating area, with its edges visible.",
  "Floor lamp": "Place exactly one tall floor lamp standing on the floor, with its full height and shade visible.",
  "Wall art": "Hang exactly one framed wall art piece flat on the wall above the sofa, fully visible.",
  Curtains: "Hang curtains on the window only, with the full length visible.",
};

export function renderGuidance(pick: PlanPickInput): string {
  const traits = traitsOf(pick).join(", ");
  const look = (pick.look || pick.name || pick.piece).trim();
  const placement = PLACEMENT[pick.piece] || `Show exactly one ${pick.piece.toLowerCase()}, fully visible.`;
  return (
    `The ${pick.piece.toLowerCase()} must be this real product and no other: ${look}` +
    (traits ? `, in ${traits}` : "") +
    `. Keep its colour, material and shape faithful to that product. ${placement}`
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
  Sofa: { minArea: 4, maxArea: 55, minW: 18, maxW: 95, minH: 10, maxH: 70, minAspect: 1.1, maxAspect: 6, centreY: [25, 90] },
  Armchair: { minArea: 2, maxArea: 35, minW: 10, maxW: 60, minH: 12, maxH: 75, minAspect: 0.45, maxAspect: 2.2, centreY: [25, 92] },
  "Coffee table": { minArea: 1, maxArea: 30, minW: 12, maxW: 70, minH: 5, maxH: 45, minAspect: 1.0, maxAspect: 7, centreY: [40, 97] },
  "Side table": { minArea: 0.4, maxArea: 18, minW: 5, maxW: 40, minH: 7, maxH: 55, minAspect: 0.3, maxAspect: 2.4, centreY: [35, 95] },
  Rug: { minArea: 4, maxArea: 65, minW: 25, maxW: 100, minH: 6, maxH: 55, minAspect: 1.2, maxAspect: 12, centreY: [55, 99] },
  "Floor lamp": { minArea: 0.4, maxArea: 22, minW: 3, maxW: 35, minH: 18, maxH: 95, minAspect: 0.08, maxAspect: 0.9, centreY: [15, 85] },
  "Wall art": { minArea: 0.6, maxArea: 35, minW: 7, maxW: 70, minH: 7, maxH: 60, minAspect: 0.35, maxAspect: 3.2, centreY: [5, 62] },
  Curtains: { minArea: 1.5, maxArea: 45, minW: 6, maxW: 70, minH: 25, maxH: 100, minAspect: 0.12, maxAspect: 2.2, centreY: [10, 75] },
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
// only the stronger detection keeps its dot. The other piece remains in
// the list below the picture without a number.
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

export function selectHotspots(candidates: DetectionCandidate[]): Hotspot[] {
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
  return kept
    .sort((a, b) => order(a.piece) - order(b.piece))
    .slice(0, 8)
    .map((c, i) => ({
      n: i + 1,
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
  const pick = input.pickId ? products.find((p) => p.id === input.pickId) || null : null;
  const piece = pick ? pick.piece : input.piece || "";
  const wanted = products.filter((p) => p.piece === piece);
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
          : i === 0
            ? "Closest match"
            : "Similar option",
    })),
  };
}
