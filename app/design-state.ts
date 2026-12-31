// One state contract for a finished design.
//
// Tash, 2026-12-31: changing style or other options made the system
// confused, numbers did not match and links did not show the exact
// item. The root problem was several pieces of state describing the
// same design in different orders and at different times: plan picks,
// forced picks, hotspots, the shopping list and the buy panel.
//
// This module is the single ordering and reconciliation rule. Every
// client canonicalises picks through here, renumbers hotspots from
// those picks, and drops any hotspot whose product id is not the
// planned product for that piece. A number can therefore only open
// the exact planned product, and the list number is the picture
// number by construction.

import { PIECE_ORDER } from "./shop-logic.ts";

export type DesignPick = {
  piece: string;
  productId: string;
  name: string;
  look: string;
  colour?: string;
  claim?: "exact" | "closest";
  styleScore?: number;
  n?: number;
};

export type DesignHotspot = {
  n: number;
  piece: string;
  productId?: string;
  x: number;
  y: number;
  bx?: number;
  by?: number;
  bw?: number;
  bh?: number;
};

export function pieceOrderIndex(piece: string): number {
  const index = PIECE_ORDER.indexOf(piece);
  return index === -1 ? PIECE_ORDER.length : index;
}

// Dedupe by piece, drop unknown pieces, sort in fixed piece order and
// stamp the shopping list number. Plan order, forced order and room
// type order can never change the numbers again.
export function canonicalPicks<T extends DesignPick>(picks: T[]): (T & { n: number })[] {
  const byPiece = new Map<string, T>();
  for (const pick of picks) {
    if (!pick || !PIECE_ORDER.includes(pick.piece)) continue;
    if (!pick.productId) continue;
    if (!byPiece.has(pick.piece)) byPiece.set(pick.piece, pick);
  }
  return Array.from(byPiece.values())
    .sort((a, b) => pieceOrderIndex(a.piece) - pieceOrderIndex(b.piece))
    .map((pick, index) => ({ ...pick, n: index + 1 }));
}

export function picksRecord<T extends DesignPick>(
  picks: T[]
): Record<string, T & { n: number }> {
  const record: Record<string, T & { n: number }> = {};
  for (const pick of canonicalPicks(picks)) record[pick.piece] = pick;
  return record;
}

// Keep only hotspots that belong to the current picks, with the exact
// planned product id, renumbered from the canonical pick order.
// Stale hotspots from a previous design, a previous style or a
// replaced product are dropped instead of merged.
export function reconcileHotspots(
  hotspots: DesignHotspot[],
  picks: DesignPick[]
): DesignHotspot[] {
  const canonical = canonicalPicks(picks);
  const byPiece = new Map(canonical.map((pick) => [pick.piece, pick]));
  const seen = new Set<string>();
  const kept: DesignHotspot[] = [];
  for (const spot of hotspots) {
    const pick = byPiece.get(spot.piece);
    if (!pick || seen.has(spot.piece)) continue;
    if (spot.productId && spot.productId !== pick.productId) continue;
    seen.add(spot.piece);
    kept.push({
      ...spot,
      n: pick.n,
      productId: pick.productId,
      x: Math.min(92, Math.max(8, spot.x)),
      y: Math.min(92, Math.max(8, spot.y)),
    });
  }
  return kept.sort((a, b) => a.n - b.n);
}

export type DesignSettings = {
  photoKey: string;
  style: string;
  budget: number;
  country: string;
  roomType: string;
  keep: string;
  remove: string;
  notes: string;
  colours: string;
  dimensions: string;
  smallRoom: boolean;
};

export function settingsFingerprint(settings: DesignSettings): string {
  return JSON.stringify([
    settings.photoKey,
    settings.style,
    settings.budget,
    settings.country,
    settings.roomType,
    settings.keep.trim(),
    settings.remove.trim(),
    settings.notes.trim(),
    settings.colours.trim(),
    settings.dimensions.trim(),
    settings.smallRoom,
  ]);
}

// A forced replacement belongs to one style, budget, room, country
// and photo. Changing any of those must not carry the old exact
// product into a new design where it fights the new settings.
export function forcedContextKey(settings: DesignSettings): string {
  return JSON.stringify([
    settings.photoKey,
    settings.style,
    settings.budget,
    settings.country,
    settings.roomType,
  ]);
}

export function exactFirstIsHonest(
  matches: { id: string; matchLabel: string }[],
  pickId?: string,
  claim: "exact" | "closest" = "exact"
): boolean {
  if (!matches.length) return true;
  if (!pickId) return matches[0].matchLabel !== "The one in your design";
  const firstLabel = claim === "closest" ? "Closest real match" : "The one in your design";
  return (
    matches[0].id === pickId &&
    matches[0].matchLabel === firstLabel &&
    matches.slice(1).every((match) => match.matchLabel === "Similar alternative")
  );
}
