import { NextRequest, NextResponse } from "next/server";
import { PIECE_ORDER, type PlanPickInput } from "../../shop-logic";
import { detectHotspots, isAllowedDesignImageUrl } from "../../detect";
import catalogue from "../../../data/products.json";

// Marking numbers on a finished design is its own step with its own
// time budget. It never uses a design from the allowance, so the
// Studio can retry marking without making a new design. Only design
// images hosted by fal are accepted, including Seedream outputs, and picks are checked against
// the real catalogue, so this cannot be used as a general detector.
export const maxDuration = 60;

const CATALOGUE_BY_ID = new Map(
  (catalogue as any[])
    .filter((p) => p.available !== false)
    .map((p) => [String(p.id), p])
);

export async function POST(req: NextRequest) {
  const startedAt = Date.now();
  let body: any;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "That request could not be read." }, { status: 400 });
  }
  const key = process.env.FAL_KEY;
  if (!key)
    return NextResponse.json({ error: "The design service is not configured yet." }, { status: 500 });
  const imageUrl = typeof body?.imageUrl === "string" ? body.imageUrl : "";
  // Seedream outputs arrive on v3b.fal.media, Flux on fal.media. The
  // allowlist in detect.ts covers every fal output host and refuses
  // everything else, so this stays a design marker, not a detector
  // for arbitrary pictures.
  if (!isAllowedDesignImageUrl(imageUrl))
    return NextResponse.json({ error: "That picture could not be marked." }, { status: 400 });

  const catalogueById = CATALOGUE_BY_ID;
  const seen = new Set<string>();
  const picks: PlanPickInput[] = Array.isArray(body?.picks)
    ? body.picks
        .filter((p: any) => p && typeof p.piece === "string" && PIECE_ORDER.includes(p.piece))
        .map((p: any): PlanPickInput | null => {
          const productId =
            typeof p.productId === "string" || typeof p.productId === "number"
              ? String(p.productId)
              : "";
          const product = productId ? catalogueById.get(productId) : undefined;
          if (!product || product.piece !== p.piece || seen.has(p.piece)) return null;
          seen.add(p.piece);
          return {
            piece: product.piece,
            productId: String(product.id),
            name: product.name,
            look: product.look,
            colour: product.colour,
          };
        })
        .filter((p: PlanPickInput | null): p is PlanPickInput => p !== null)
        .slice(0, PIECE_ORDER.length)
    : [];
  if (!picks.length)
    return NextResponse.json({ hotspots: [], requested: 0, located: 0, missing: [] });

  const imgW = Number(body?.imageWidth) || 0;
  const imgH = Number(body?.imageHeight) || 0;
  const hotspots = await detectHotspots(
    imageUrl, picks, key, Date.now() + 50000, imgW, imgH
  );
  const missing = picks
    .map((p) => p.piece)
    .filter((piece) => !hotspots.some((h) => h.piece === piece));
  console.info(
    `[detect] route returned=${hotspots.length} of=${picks.length} totalMs=${Date.now() - startedAt}`
  );
  return NextResponse.json({
    hotspots,
    requested: picks.length,
    located: hotspots.length,
    missing,
  });
}
