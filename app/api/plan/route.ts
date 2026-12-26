import { NextRequest, NextResponse } from "next/server";
import catalogue from "../../../data/products.json";

// Catalogue guided planning. Before a design is rendered, one real product
// is preselected for each main piece from the catalogue, so the render is
// guided by products that actually exist and can be bought. Picks prefer
// products that fit the chosen style, and the set is chosen to stay within
// the visitor's room budget where the catalogue prices allow it.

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

const PIECES = [
  "Sofa",
  "Armchair",
  "Coffee table",
  "Side table",
  "Rug",
  "Floor lamp",
  "Wall art",
  "Curtains",
];

export async function POST(req: NextRequest) {
  let body: any;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "That request could not be read. Please try again." }, { status: 400 });
  }
  const { style, budget } = body ?? {};
  const styleName = typeof style === "string" && style.length <= 60 ? style : null;
  const budgetNum =
    typeof budget === "number" && Number.isFinite(budget) && budget > 0 && budget <= 100000
      ? budget
      : null;

  // Candidate pool per piece: products that fit the style when the
  // catalogue has any, otherwise every product for that piece.
  const pools = new Map<string, Product[]>();
  for (const piece of PIECES) {
    const all = PRODUCTS.filter((p) => p.piece === piece);
    const styled = styleName ? all.filter((p) => p.styles.includes(styleName)) : [];
    pools.set(piece, styled.length ? styled : all);
  }

  const picks = new Map<string, Product>();
  if (budgetNum === null) {
    for (const piece of PIECES) {
      const pool = pools.get(piece) || [];
      if (pool.length) picks.set(piece, pool[0]);
    }
  } else {
    // Start from the cheapest fitting product per piece, then upgrade
    // piece by piece to the priciest option that keeps the running total
    // within budget. If even the cheapest set is over budget, the cheapest
    // set stands: it is the closest the catalogue can get.
    for (const piece of PIECES) {
      const pool = pools.get(piece) || [];
      if (!pool.length) continue;
      picks.set(piece, pool.reduce((a, b) => (b.price < a.price ? b : a)));
    }
    let total = Array.from(picks.values()).reduce((sum, p) => sum + p.price, 0);
    // The budget is a hard ceiling. If even the cheapest style fitting
    // set is over budget, swap pieces to the cheapest product overall
    // for that piece, biggest saving first, until the total fits.
    if (total > budgetNum) {
      const swaps: { piece: string; saving: number; product: Product }[] = [];
      for (const piece of PIECES) {
        const current = picks.get(piece);
        if (!current) continue;
        const all = PRODUCTS.filter((p) => p.piece === piece);
        if (!all.length) continue;
        const cheapest = all.reduce((a, b) => (b.price < a.price ? b : a));
        if (cheapest.id !== current.id) {
          swaps.push({ piece, saving: current.price - cheapest.price, product: cheapest });
        }
      }
      swaps.sort((a, b) => b.saving - a.saving);
      for (const s of swaps) {
        if (total <= budgetNum) break;
        const current = picks.get(s.piece)!;
        total += s.product.price - current.price;
        picks.set(s.piece, s.product);
      }
    }
    // Hard ceiling: if the cheapest full set still exceeds the budget,
    // rebuild as a smaller honest plan inside budget, highest priority
    // pieces first, cheapest product per piece. No upgrades in this mode,
    // so one expensive piece cannot eat the whole budget.
    let subsetMode = false;
    if (total > budgetNum) {
      subsetMode = true;
      picks.clear();
      total = 0;
      for (const piece of PIECES) {
        const all = PRODUCTS.filter((p) => p.piece === piece);
        if (!all.length) continue;
        const cheapest = all.reduce((a, b) => (b.price < a.price ? b : a));
        if (total + cheapest.price <= budgetNum) {
          picks.set(piece, cheapest);
          total += cheapest.price;
        }
      }
    }
    for (const piece of subsetMode ? [] : PIECES) {
      const current = picks.get(piece);
      if (!current) continue;
      const room = budgetNum - (total - current.price);
      const affordable = (pools.get(piece) || []).filter((p) => p.price <= room);
      if (!affordable.length) continue;
      const best = affordable.reduce((a, b) => (b.price > a.price ? b : a));
      if (best.id !== current.id) {
        total += best.price - current.price;
        picks.set(piece, best);
      }
    }
  }

  const planTotal = Array.from(picks.values()).reduce((sum, p) => sum + p.price, 0);
  return NextResponse.json({
    total: Math.round(planTotal * 100) / 100,
    budget: budgetNum,
    withinBudget: budgetNum === null ? null : planTotal <= budgetNum,
    picks: PIECES.filter((piece) => picks.has(piece)).map((piece) => {
      const p = picks.get(piece)!;
      return { piece, productId: p.id, name: p.name, look: p.look, colour: p.colour, retailer: p.retailer, price: p.price, currency: p.currency };
    }),
  });
}
