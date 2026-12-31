import { NextRequest, NextResponse } from "next/server";
import catalogue from "../../../data/products.json";
import { rankMatches, type CatalogueProduct } from "../../shop-logic";
import { assessStyleCompatibility } from "../../style-definitions";

// Product matching for the Studio buy panel. The catalogue holds real
// products from real store listings. This route never invents a product, a
// price or a link, and never prints a similarity percentage. When the
// caller passes pickId, the product the design was built around, that exact
// product is always first and its category decides the alternatives, so a
// tapped number opens the same product every time.
const PRODUCTS = catalogue as CatalogueProduct[];

export async function POST(req: NextRequest) {
  let body: any;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "That request could not be read. Please try again." }, { status: 400 });
  }
  const { piece, style, colour, pickId, claim } = body ?? {};
  if ((!piece || typeof piece !== "string") && (!pickId || typeof pickId !== "string"))
    return NextResponse.json({ piece: "", products: [] });

  const styleName = typeof style === "string" && style.length <= 60 ? style : undefined;
  const picked = typeof pickId === "string" ? PRODUCTS.find((p) => p.id === pickId) : undefined;
  // Server decides the claim. A style incompatible planned product can
  // never be relabelled exact by a client.
  const serverClaim =
    claim === "closest" || (picked && styleName && !assessStyleCompatibility(picked, styleName).compatible)
      ? "closest"
      : "exact";
  const result = rankMatches(PRODUCTS, {
    piece: typeof piece === "string" && piece.length <= 40 ? piece : undefined,
    style: styleName,
    colour: typeof colour === "string" && colour.length <= 60 ? colour : null,
    pickId: typeof pickId === "string" && pickId.length <= 80 ? pickId : undefined,
    claim: serverClaim,
  });

  return NextResponse.json({
    piece: result.piece,
    products: result.products.map((p) => ({
      id: p.id,
      piece: p.piece,
      name: p.name,
      brand: p.brand,
      price: p.price,
      currency: p.currency,
      retailer: p.retailer,
      // Product photos are served from our own site. The catalogue image
      // links are signed retailer CDN links that expire, which left the
      // buy panel with broken photos. The local copy is named by product
      // id and the address is absolute so the Android app loads it too.
      image: `https://picturemyroom.com/products/${p.id}.jpg`,
      url: p.url,
      look: p.look,
      colour: p.colour,
      matchLabel: p.matchLabel,
    })),
  });
}
