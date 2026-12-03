import { NextRequest, NextResponse } from "next/server";
import catalogue from "../../../data/products.json";

// Product matching for the Studio buy panel. The catalogue holds real
// products collected from real store listings (see data/products.json);
// this route never invents a product, a price or a link, and it never
// prints a similarity percentage, because the ranking is style and colour
// based and a precise percentage would be made up. Instead the order and
// the labels carry the meaning: when the caller passes the id of the
// product the design was built around (pickId), that product comes first
// labelled "The one in your design", and the next closest products follow
// labelled "Similar option".

type Product = {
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

const PRODUCTS = catalogue as Product[];

const COLOUR_HEX: Record<string, string> = {
  white: "#f5f5f2",
  ivory: "#f5f0e1",
  cream: "#f3ead8",
  beige: "#d6c7a8",
  natural: "#cbb694",
  taupe: "#a08b76",
  grey: "#8a8a8a",
  charcoal: "#4a4a4a",
  black: "#1d1d1d",
  brown: "#7a5230",
  walnut: "#6b4632",
  blue: "#3a5f8a",
  navy: "#22304a",
  turquoise: "#4fb3ac",
  teal: "#2f7f7a",
  green: "#5f7355",
  olive: "#7a7d46",
  yellow: "#e3c565",
  mustard: "#d9a441",
  orange: "#d97b36",
  rust: "#b05c38",
  red: "#a03a32",
  burgundy: "#6e2434",
  pink: "#e3b7c4",
  purple: "#7a5f8f",
  gold: "#c9a227",
  silver: "#c0c0c0",
};

function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return null;
  const n = parseInt(m[1], 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

function colourDistance(aHex: string, bHex: string): number | null {
  const a = hexToRgb(aHex);
  const b = hexToRgb(bHex);
  if (!a || !b) return null;
  const dr = a.r - b.r;
  const dg = a.g - b.g;
  const db = a.b - b.b;
  return Math.sqrt(dr * dr + dg * dg + db * db);
}

export async function POST(req: NextRequest) {
  let body: any;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "That request could not be read. Please try again." }, { status: 400 });
  }
  const { piece, style, colour, pickId } = body ?? {};
  if (!piece || typeof piece !== "string")
    return NextResponse.json({ products: [] });

  const wanted = PRODUCTS.filter((p) => p.piece === piece);
  if (!wanted.length) return NextResponse.json({ products: [] });

  const pick =
    typeof pickId === "string" && pickId
      ? wanted.find((p) => p.id === pickId) || null
      : null;

  const target = typeof colour === "string" && colour ? hexToRgb(colour) : null;

  const ranked = wanted
    .filter((p) => !pick || p.id !== pick.id)
    .map((p, i) => {
      const styleRank = style && p.styles.includes(style) ? 0 : 1;
      let dist = Number.POSITIVE_INFINITY;
      if (target) {
        const productHex = COLOUR_HEX[(p.colour || "").toLowerCase()];
        if (productHex) {
          const d = colourDistance(productHex, colour as string);
          if (d !== null) dist = d;
        }
      }
      return { p, i, styleRank, dist };
    })
    .sort((a, b) => a.styleRank - b.styleRank || a.dist - b.dist || a.i - b.i)
    .map(({ p }) => p);

  const ordered = pick ? [pick, ...ranked] : ranked;
  const top = ordered.slice(0, 3);

  return NextResponse.json({
    products: top.map((p) => ({
      id: p.id,
      name: p.name,
      brand: p.brand,
      price: p.price,
      currency: p.currency,
      retailer: p.retailer,
      image: p.image,
      url: p.url,
      look: p.look,
      matchLabel: pick && p.id === pick.id ? "The one in your design" : "Similar option",
    })),
  });
}
