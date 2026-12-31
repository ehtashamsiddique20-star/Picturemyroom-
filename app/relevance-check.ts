// Cheap relevance verification. No paid model call.
//
// After Florence finds a pictured piece, the client reads the average
// colour inside that detection box from the design image it already
// has. This module compares that colour family, plus the box aspect
// ratio, with the planned catalogue product. Only a strong mismatch
// downgrades an exact claim to closest. Weak or ambiguous evidence
// keeps the claim, because average colour inside a box also includes
// background, shadow and neighbouring pieces.

export type RelevancePick = {
  piece: string;
  name?: string;
  look?: string;
  colour?: string;
  claim?: "exact" | "closest";
};

export type RelevanceBox = { bw?: number; bh?: number };

type Family =
  | "black" | "white" | "grey" | "beige" | "brown" | "red" | "orange"
  | "yellow" | "green" | "blue" | "purple" | "pink" | "unknown";

const NEUTRAL: Family[] = ["black", "white", "grey", "beige"];

function parseHex(hex?: string | null): [number, number, number] | null {
  if (!hex) return null;
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return null;
  const n = parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function colourFamilyOfHex(hex?: string | null): Family {
  const rgb = parseHex(hex);
  if (!rgb) return "unknown";
  const [r, g, b] = rgb.map((v) => v / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const lightness = (max + min) / 2;
  const delta = max - min;
  const saturation = delta === 0 ? 0 : delta / (1 - Math.abs(2 * lightness - 1) || 1);
  if (lightness < 0.08) return "black";
  if (lightness > 0.93 && saturation < 0.35) return "white";
  if (saturation < 0.12) return lightness > 0.72 ? "white" : "grey";
  let hue = 0;
  if (max === r) hue = ((g - b) / delta) % 6;
  else if (max === g) hue = (b - r) / delta + 2;
  else hue = (r - g) / delta + 4;
  hue *= 60;
  if (hue < 0) hue += 360;
  // Warm low saturation colours are beige or brown, not orange or red.
  if (hue >= 15 && hue < 55 && saturation < 0.38)
    return lightness > 0.55 ? "beige" : "brown";
  if (hue < 15 || hue >= 345) return lightness > 0.72 && saturation < 0.55 ? "pink" : "red";
  if (hue < 45) return lightness < 0.32 ? "brown" : "orange";
  if (hue < 70) return "yellow";
  if (hue < 165) return "green";
  if (hue < 255) return "blue";
  if (hue < 320) return "purple";
  return "pink";
}

const COLOUR_WORDS: Record<string, Family> = {
  black: "black", charcoal: "black", white: "white", ivory: "white",
  cream: "beige", beige: "beige", sand: "beige", natural: "beige",
  grey: "grey", gray: "grey", silver: "grey", brown: "brown",
  walnut: "brown", oak: "brown", wood: "brown", tan: "brown",
  red: "red", burgundy: "red", rust: "orange", orange: "orange",
  terracotta: "orange", yellow: "yellow", gold: "yellow", brass: "yellow",
  green: "green", emerald: "green", sage: "green", olive: "green",
  blue: "blue", navy: "blue", teal: "blue", turquoise: "blue",
  purple: "purple", pink: "pink",
};

export function expectedColourFamilies(pick: RelevancePick): Family[] {
  const text = `${pick.colour || ""} ${pick.look || ""} ${pick.name || ""}`.toLowerCase();
  if (/multicolou?r|multi-colou?r|patterned|floral|abstract/.test(text) && !pick.colour)
    return [];
  const found: Family[] = [];
  // Catalogue colour field is authoritative. Only fall back to look/name
  // words when it carries no known colour.
  const colourText = (pick.colour || "").toLowerCase();
  for (const [word, family] of Object.entries(COLOUR_WORDS))
    if (new RegExp(`\\b${word}\\b`).test(colourText) && !found.includes(family))
      found.push(family);
  if (found.length) return found;
  for (const [word, family] of Object.entries(COLOUR_WORDS))
    if (new RegExp(`\\b${word}\\b`).test(text) && !found.includes(family))
      found.push(family);
  return found.slice(0, 3);
}

function familiesCompatible(expected: Family, pictured: Family): boolean {
  if (expected === pictured) return true;
  const groups: Family[][] = [
    ["white", "beige", "grey"],
    ["beige", "brown", "orange", "yellow"],
    ["brown", "red", "orange"],
    ["black", "blue"],
    ["blue", "green", "purple"],
    ["red", "pink", "purple"],
    ["yellow", "green", "beige"],
  ];
  return groups.some((g) => g.includes(expected) && g.includes(pictured));
}

export function strongColourMismatch(
  pick: RelevancePick,
  picturedHex?: string | null
): boolean {
  const expected = expectedColourFamilies(pick);
  const pictured = colourFamilyOfHex(picturedHex);
  if (!expected.length || pictured === "unknown") return false;
  if (expected.some((family) => familiesCompatible(family, pictured))) return false;
  // Neutral pictured crop against a saturated product can be shadow,
  // background or pale fabric in bright light. Only a saturated pictured
  // colour, or black against a light neutral product, is strong enough.
  if (NEUTRAL.includes(pictured))
    return pictured === "black" && expected.some((f) => f === "white" || f === "beige");
  return true;
}

export function strongShapeMismatch(pick: RelevancePick, box?: RelevanceBox): boolean {
  if (!box?.bw || !box?.bh) return false;
  const aspect = box.bw / box.bh;
  const text = `${pick.look || ""} ${pick.name || ""}`.toLowerCase();
  if (/\b(round|oval|circular)\b/.test(text)) return aspect > 2.4 || aspect < 0.42;
  if (/\bsquare\b/.test(text)) return aspect > 2.6 || aspect < 0.38;
  if (/\brectangular\b/.test(text) && pick.piece === "Coffee table")
    return aspect < 0.75;
  return false;
}

export function verifiedClaim(
  pick: RelevancePick,
  picturedHex?: string | null,
  box?: RelevanceBox
): "exact" | "closest" {
  if (pick.claim !== "exact") return "closest";
  return strongColourMismatch(pick, picturedHex) || strongShapeMismatch(pick, box)
    ? "closest"
    : "exact";
}
