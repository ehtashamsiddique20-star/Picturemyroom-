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
  claim?: "exact" | "closest";
  styleScore?: number;
  imageUrl?: string;
  imageKind?: "isolated" | "scene" | "unknown";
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
  if (pick.claim === "closest") {
    return (
      `Show exactly one ${pick.piece.toLowerCase()} in the chosen style. ` +
      `The real product linked for this number is only the closest catalogue match, not the exact pictured product, ` +
      `so do not claim or force the pictured piece to copy ${look}. ${placement}`
    );
  }
  return (
    `The ${pick.piece.toLowerCase()} must be this exact real product and no substitute: ${look}` +
    (traits ? `, in ${traits}` : "") +
    `. Copy its exact colour, shape, proportions, material, legs or base, arms or edges, pattern and distinctive details. ` +
    `Do not redesign it, recolour it, simplify it or replace it with a similar ${pick.piece.toLowerCase()}. ` +
    `Style styling must never override this product identity. ${placement}`
  );
}

export function exactProductLockPrompt(picks: PlanPickInput[]): string {
  const exact = picks.filter((pick) => pick.claim !== "closest");
  const closest = picks.filter((pick) => pick.claim === "closest");
  const exactText = exact.length
    ? `Exact product lock: ${exact.map((pick) => `exactly one ${pick.piece.toLowerCase()} copied from its reference and named product`).join(", ")}. ` +
      `No duplicate seating, no matching extra armchairs, no second sofa, and no extra copy of any named piece. ` +
      `Never change an exact product shape, colour, material, pattern, proportions, legs, arms, edges or details for style. `
    : "";
  const closestText = closest.length
    ? `Closest match pieces are generic style pieces only and must not be presented as exact products: ${closest.map((pick) => pick.piece.toLowerCase()).join(", ")}. `
    : "";
  return exactText + closestText;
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
  Sofa: { minArea: 1.5, maxArea: 70, minW: 10, maxW: 100, minH: 5, maxH: 85, minAspect: 0.6, maxAspect: 9, centreY: [12, 97] },
  Armchair: { minArea: 0.6, maxArea: 45, minW: 5, maxW: 70, minH: 6, maxH: 90, minAspect: 0.25, maxAspect: 3.2, centreY: [12, 97] },
  "Coffee table": { minArea: 0.3, maxArea: 40, minW: 6, maxW: 85, minH: 2.5, maxH: 60, minAspect: 0.5, maxAspect: 10, centreY: [25, 99] },
  "Side table": { minArea: 0.12, maxArea: 28, minW: 2.5, maxW: 55, minH: 3.5, maxH: 70, minAspect: 0.18, maxAspect: 3.5, centreY: [20, 98] },
  Rug: { minArea: 1.2, maxArea: 80, minW: 12, maxW: 100, minH: 3, maxH: 70, minAspect: 0.7, maxAspect: 16, centreY: [38, 99] },
  "Floor lamp": { minArea: 0.1, maxArea: 32, minW: 1.5, maxW: 50, minH: 9, maxH: 100, minAspect: 0.04, maxAspect: 1.6, centreY: [8, 95] },
  "Wall art": { minArea: 0.2, maxArea: 50, minW: 4, maxW: 85, minH: 4, maxH: 75, minAspect: 0.2, maxAspect: 4.5, centreY: [3, 78] },
  Curtains: { minArea: 0.5, maxArea: 60, minW: 3, maxW: 85, minH: 12, maxH: 100, minAspect: 0.06, maxAspect: 3.2, centreY: [5, 88] },
};

export function scoreBox(piece: string, box: DetectionBox): number {
  const rule = RULES[piece];
  if (![box.bx, box.by, box.bw, box.bh].every((v) => Number.isFinite(v))) return 0;
  if (box.bw <= 0 || box.bh <= 0) return 0;
  // Clamp boxes that spill slightly past an edge instead of rejecting a
  // correctly found piece that touches the picture border.
  const bx = Math.max(0, Math.min(99, box.bx));
  const by = Math.max(0, Math.min(99, box.by));
  const bw = Math.min(box.bw, 100 - bx);
  const bh = Math.min(box.bh, 100 - by);
  if (bw <= 0 || bh <= 0) return 0;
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

// Last resort for a box the detector returned for this exact piece
// phrase but the strict plausibility rules rejected, for example a rug
// cropped thin by the picture edge or a lamp partly out of frame in a
// Seedream portrait. The box must still sit inside the picture with a
// sane size, and it scores below every plausible box so conflict
// resolution always prefers a confident detection. Tash, 2026-12-30:
// exact products showed with no numbers at all, so a returned box for
// the named piece must not be thrown away over a size rule alone.
export function fallbackBox(piece: string, boxes: DetectionBox[]): DetectionCandidate | null {
  let best: DetectionCandidate | null = null;
  for (const box of boxes) {
    if (![box.bx, box.by, box.bw, box.bh].every((v) => Number.isFinite(v))) continue;
    const bx = Math.max(0, Math.min(99, box.bx));
    const by = Math.max(0, Math.min(99, box.by));
    const bw = Math.min(box.bw, 100 - bx);
    const bh = Math.min(box.bh, 100 - by);
    if (bw < 1.5 || bh < 1.5) continue;
    const area = (bw * bh) / 100;
    if (area < 0.05 || area > 85) continue;
    const centreX = bx + bw / 2;
    const centreY = by + bh / 2;
    if (centreX < 2 || centreX > 98 || centreY < 2 || centreY > 98) continue;
    const score = 0.5 + Math.min(0.4, area / 100);
    if (!best || score > best.score)
      best = { piece, bx, by, bw, bh, score };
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
      const sameObject = centreGap < 4 || overlapRatio(candidate, k) > 0.85;
      const confusable = CONFUSABLE.some(
        ([a, b]) =>
          (a === candidate.piece && b === k.piece) || (b === candidate.piece && a === k.piece)
      );
      // A rug under a coffee table and art above a sofa overlap on screen
      // while being different objects, so overlap alone only rejects
      // confusable pairs or near identical centres.
      return centreGap < 3 || (sameObject && confusable);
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
    .map((c) => {
      const bx = Math.max(0, Math.min(99, c.bx));
      const by = Math.max(0, Math.min(99, c.by));
      const bw = Math.max(0, Math.min(c.bw, 100 - bx));
      const bh = Math.max(0, Math.min(c.bh, 100 - by));
      // Prefer a point inside the visible piece, not the geometric edge
      // of a perspective box. Rugs sit a little above box centre so the
      // dot does not land on bare floor at the near edge. The 8 percent
      // margin keeps a 42px phone dot fully inside the picture.
      const yFraction = c.piece === "Rug" ? 0.42 : c.piece === "Curtains" ? 0.45 : 0.5;
      return {
        n: numberFor(c.piece),
        piece: c.piece,
        productId: c.productId,
        x: Math.min(92, Math.max(8, Math.round(bx + bw / 2))),
        y: Math.min(92, Math.max(8, Math.round(by + bh * yFraction))),
        bx,
        by,
        bw,
        bh,
      };
    });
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
  input: { piece?: string; style?: string; colour?: string | null; pickId?: string; claim?: "exact" | "closest" }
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
          ? input.claim === "closest"
            ? "Closest real match"
            : "The one in your design"
          : pick
            ? "Similar alternative"
            : i === 0
              ? "Closest match"
              : "Similar alternative",
    })),
  };
}

// Florence response parsing. The fal endpoint has returned boxes in more
// than one coordinate space over time: original image pixels, the
// downscaled annotated image pixels, a 0 to 1000 grid, and normalised
// 0 to 1 values. Assuming one space silently shrank every box, the
// plausibility rules then rejected real pieces, and no numbers showed
// on the picture. This parser tries every plausible space and keeps the
// one whose boxes best fit the piece being looked for.
export type LabelledBox = DetectionBox & { label: string };

function rawBoxes(payload: any): { raw: any[]; annW: number; annH: number } {
  // Florence results have arrived at the top level and nested under
  // data or output wrappers depending on the queue response shape.
  const roots = [payload, payload?.data, payload?.output, payload?.result].filter(Boolean);
  let annW = 0;
  let annH = 0;
  for (const root of roots) {
    annW = annW || Number(root?.image?.width) || 0;
    annH = annH || Number(root?.image?.height) || 0;
  }
  for (const root of roots) {
    const candidates = [
      root?.results?.bboxes,
      root?.results?.boxes,
      root?.bboxes,
      root?.boxes,
      root?.detections,
      Array.isArray(root?.results) ? root.results : null,
    ];
    for (const c of candidates) if (Array.isArray(c) && c.length) return { raw: c, annW, annH };
  }
  return { raw: [], annW, annH };
}

function rawToXYWH(b: any): { x: number; y: number; w: number; h: number; label: string } | null {
  const label = String(b?.label || b?.name || b?.class || b?.text || b?.category || "");
  const nested = b?.bbox && typeof b.bbox === "object" && !Array.isArray(b.bbox) ? b.bbox
    : b?.box && typeof b.box === "object" && !Array.isArray(b.box) ? b.box : null;
  if (nested) return rawToXYWH({ ...nested, label: nested.label || label });
  const arr = Array.isArray(b) ? b
    : Array.isArray(b?.bbox) ? b.bbox
    : Array.isArray(b?.box) ? b.box
    : Array.isArray(b?.coordinates) ? b.coordinates : null;
  if (arr && arr.length >= 4) {
    const [x1, y1, x2, y2] = arr.map(Number);
    if ([x1, y1, x2, y2].every(Number.isFinite))
      return { x: x1, y: y1, w: x2 - x1, h: y2 - y1, label };
    return null;
  }
  const x = Number(b?.x ?? b?.x_min ?? b?.xmin ?? b?.x1 ?? b?.left);
  const y = Number(b?.y ?? b?.y_min ?? b?.ymin ?? b?.y1 ?? b?.top);
  let w = Number(b?.w ?? b?.width);
  let h = Number(b?.h ?? b?.height);
  const x2 = Number(b?.x_max ?? b?.xmax ?? b?.x2 ?? b?.right);
  const y2 = Number(b?.y_max ?? b?.ymax ?? b?.y2 ?? b?.bottom);
  if (!Number.isFinite(w) && Number.isFinite(x2)) w = x2 - x;
  if (!Number.isFinite(h) && Number.isFinite(y2)) h = y2 - y;
  if (![x, y, w, h].every(Number.isFinite) || w <= 0 || h <= 0) return null;
  return { x, y, w, h, label };
}

export function parseFlorenceBoxes(
  payload: any,
  piece: string,
  imgW: number,
  imgH: number
): LabelledBox[] {
  const { raw, annW, annH } = rawBoxes(payload);
  const items = raw.map(rawToXYWH).filter((v): v is NonNullable<typeof v> => v !== null);
  if (!items.length) return [];
  const maxCoord = Math.max(...items.map((i) => Math.max(i.x + i.w, i.y + i.h)));
  const spaces: { w: number; h: number }[] = [];
  if (maxCoord <= 1.01) spaces.push({ w: 1, h: 1 });
  // The returned annotated image dimensions describe the canvas fal
  // drew the boxes on, so that space is tried before render pixels.
  if (annW > 0 && annH > 0) spaces.push({ w: annW, h: annH });
  if (imgW > 0 && imgH > 0 && (imgW !== annW || imgH !== annH)) spaces.push({ w: imgW, h: imgH });
  spaces.push({ w: 1000, h: 1000 });
  if (maxCoord <= 100.5) spaces.push({ w: 100, h: 100 });
  const pct = (v: number) => Math.round(v * 10) / 10;
  let best: { boxes: LabelledBox[]; quality: number } | null = null;
  for (const space of spaces) {
    const boxes: LabelledBox[] = items.map((i) => ({
      bx: pct((i.x / space.w) * 100),
      by: pct((i.y / space.h) * 100),
      bw: pct((i.w / space.w) * 100),
      bh: pct((i.h / space.h) * 100),
      label: i.label,
    }));
    const inside = boxes.filter(
      (b) => b.bx >= -2 && b.by >= -2 && b.bx + b.bw <= 102 && b.by + b.bh <= 102
    ).length;
    const plausible = piece
      ? Math.max(0, ...boxes.map((b) => scoreBox(piece, b)))
      : boxes.length;
    const quality = plausible * 10 + inside;
    if (!best || quality > best.quality + 1) best = { boxes, quality };
  }
  return best ? best.boxes : [];
}

const LABEL_SYNONYMS: Record<string, string[]> = {
  Sofa: ["sofa", "couch", "sectional", "loveseat"],
  Armchair: ["armchair", "accent chair", "lounge chair", "chair"],
  "Coffee table": ["coffee table", "center table", "centre table"],
  "Side table": ["side table", "end table", "bedside table", "accent table"],
  Rug: ["rug", "carpet"],
  "Floor lamp": ["floor lamp", "standing lamp", "lamp"],
  "Wall art": ["wall art", "artwork", "framed picture", "picture", "painting", "canvas"],
  Curtains: ["curtain", "drape", "window treatment"],
};

// Broad detection fallback: one call asking for all furniture returns
// labelled boxes. Assign each box to the planned piece its label names,
// keeping the most plausible box per piece. Unlabelled boxes are only
// used when exactly one planned piece is still missing.
export function assignBroadBoxes(
  boxes: LabelledBox[],
  picks: PlanPickInput[]
): DetectionCandidate[] {
  const out: DetectionCandidate[] = [];
  const used = new Set<LabelledBox>();
  for (const pick of picks) {
    const words = LABEL_SYNONYMS[pick.piece] || [pick.piece.toLowerCase()];
    const labelled = boxes.filter((b) => {
      if (used.has(b)) return false;
      const label = b.label.toLowerCase();
      return label && words.some((w) => label.includes(w));
    });
    // When the broad call returns boxes without usable labels, assign
    // by plausibility for each planned piece instead of discarding
    // every box. A box is never reused for two pieces.
    const pool = labelled.length ? labelled : boxes.filter((b) => !used.has(b));
    const best = bestBox(pick.piece, pool) || fallbackBox(pick.piece, pool);
    if (best) {
      const source = pool.find(
        (b) => b.bx === best.bx && b.by === best.by && b.bw === best.bw && b.bh === best.bh
      );
      if (source) used.add(source);
      out.push({ ...best, productId: pick.productId });
    }
  }
  return out;
}

// Nearest fal kontext aspect ratio for the uploaded photo, so the output
// keeps the photo shape instead of being reframed square.
export function aspectRatioFor(width: number, height: number): string | undefined {
  if (!width || !height || width <= 0 || height <= 0) return undefined;
  const options: [string, number][] = [
    ["21:9", 21 / 9], ["16:9", 16 / 9], ["3:2", 3 / 2], ["4:3", 4 / 3],
    ["1:1", 1], ["3:4", 3 / 4], ["2:3", 2 / 3], ["9:16", 9 / 16], ["9:21", 9 / 21],
  ];
  const ratio = width / height;
  return options.sort(
    (a, b) => Math.abs(Math.log(ratio / a[1])) - Math.abs(Math.log(ratio / b[1]))
  )[0][0];
}
