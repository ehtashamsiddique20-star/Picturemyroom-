import { NextRequest, NextResponse } from "next/server";
import catalogue from "../../../data/products.json";
import { choosePlanPicks, roomPieces } from "../../style-definitions";
import { canonicalPicks } from "../../design-state";

// Catalogue guided planning. Before a design is rendered, one real product
// is preselected for each main piece from the catalogue, so the render is
// guided by products that actually exist and can be bought. Picks are
// scored for the chosen style in style-definitions, so different styles
// plan around different real products wherever the catalogue allows, and
// the set stays within the visitor's room budget, which is a hard ceiling.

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
  available?: boolean;
};

const PRODUCTS = catalogue as Product[];

// Planning is deterministic for a style, budget and room while the
// catalogue in this deployment is unchanged. Cache the finished plan
// in the warm server process so repeat style switches and retries do
// not redo catalogue scoring or wait on another identical calculation.
const PLAN_CACHE = new Map<string, unknown>();
const PLAN_CACHE_MAX = 128;

export async function POST(req: NextRequest) {
  const startedAt = Date.now();
  let body: any;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "That request could not be read. Please try again." }, { status: 400 });
  }
  const { style, budget, roomType } = body ?? {};
  const styleName = typeof style === "string" && style.length <= 60 ? style : "";
  const budgetNum =
    typeof budget === "number" && Number.isFinite(budget) && budget > 0 && budget <= 100000
      ? budget
      : null;

  const roomName = typeof roomType === "string" && roomType.length <= 40 ? roomType : "Living room";
  const cacheKey = `${styleName}|${budgetNum ?? ""}|${roomName}`;
  const cached = PLAN_CACHE.get(cacheKey);
  if (cached) {
    console.info(`[plan] cache=hit totalMs=${Date.now() - startedAt}`);
    return NextResponse.json(cached);
  }
  const pieces = roomPieces(roomName);
  const picks = choosePlanPicks(PRODUCTS, styleName, budgetNum, roomName);
  const planTotal = Array.from(picks.values()).reduce((sum, p) => sum + p.price, 0);
  const result = {
    total: Math.round(planTotal * 100) / 100,
    budget: budgetNum,
    withinBudget: budgetNum === null ? null : planTotal <= budgetNum,
    roomType: roomName,
    picks: canonicalPicks(
      pieces.filter((piece) => picks.has(piece)).map((piece) => {
        const p = picks.get(piece)!;
        return { piece, productId: p.id, name: p.name, look: p.look, colour: p.colour, retailer: p.retailer, price: p.price, currency: p.currency, claim: p.claim, styleScore: p.styleScore, styleCompatible: p.styleCompatible };
      })
    ),
  };
  if (PLAN_CACHE.size >= PLAN_CACHE_MAX) {
    const oldest = PLAN_CACHE.keys().next().value;
    if (oldest) PLAN_CACHE.delete(oldest);
  }
  PLAN_CACHE.set(cacheKey, result);
  console.info(`[plan] cache=miss picks=${result.picks.length} totalMs=${Date.now() - startedAt}`);
  return NextResponse.json(result);
}
