// Saved projects for the Studio.
//
// Honest scope: projects are saved in this browser on this device only,
// keyed to the signed in account. They do not sync to other devices and
// they are not stored on our servers. True account sync needs a Supabase
// migration first, because the projects table in supabase-schema.sql has
// row level security on with no policies and points at public.users
// instead of the signed in auth user, so the browser cannot write to it
// today. The copy in the Studio and on the plans says "on this device"
// for exactly this reason.

export type SavedItem = {
  n: number;
  piece: string;
  productId: string;
  name: string;
  retailer?: string;
  price?: number;
  currency?: string;
  url?: string;
  look?: string;
  colour?: string;
  claim?: "exact" | "closest";
};

export type SavedHotspot = {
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

export type SavedProject = {
  id: string;
  createdAt: string;
  title: string;
  style: string;
  roomType: string;
  budget: number;
  country: "CA" | "US";
  // The room photo as a data URL, so the project can be reopened and
  // redesigned on this device.
  photo: string;
  // The design picture. Stored as a data URL copy when the browser could
  // fetch it, otherwise the original picture address.
  result: string;
  items: SavedItem[];
  hotspots: SavedHotspot[];
};

export const MAX_SAVED_PROJECTS = 20;

export function savedProjectsKey(accountId: string): string {
  return `pmr.savedProjects.${accountId}`;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function cleanItem(value: unknown): SavedItem | null {
  if (!isRecord(value)) return null;
  const n = Number(value.n);
  if (!Number.isFinite(n) || n < 1) return null;
  if (typeof value.piece !== "string" || !value.piece) return null;
  if (typeof value.productId !== "string" || !value.productId) return null;
  if (typeof value.name !== "string" || !value.name) return null;
  const item: SavedItem = {
    n,
    piece: value.piece,
    productId: value.productId,
    name: value.name,
  };
  if (typeof value.retailer === "string" && value.retailer) item.retailer = value.retailer;
  if (typeof value.price === "number" && Number.isFinite(value.price) && value.price >= 0)
    item.price = value.price;
  if (typeof value.currency === "string" && value.currency) item.currency = value.currency;
  if (typeof value.url === "string" && /^https:\/\//.test(value.url)) item.url = value.url;
  if (typeof value.look === "string" && value.look) item.look = value.look;
  if (typeof value.colour === "string" && value.colour) item.colour = value.colour;
  item.claim = value.claim === "exact" ? "exact" : "closest";
  return item;
}

function cleanHotspot(value: unknown): SavedHotspot | null {
  if (!isRecord(value)) return null;
  const n = Number(value.n);
  const x = Number(value.x);
  const y = Number(value.y);
  if (!Number.isFinite(n) || !Number.isFinite(x) || !Number.isFinite(y)) return null;
  if (typeof value.piece !== "string" || !value.piece) return null;
  const spot: SavedHotspot = { n, piece: value.piece, x, y };
  if (typeof value.productId === "string" && value.productId) spot.productId = value.productId;
  for (const field of ["bx", "by", "bw", "bh"] as const) {
    const v = Number(value[field]);
    if (Number.isFinite(v)) spot[field] = v;
  }
  return spot;
}

export function parseSavedProjects(raw: string | null): SavedProject[] {
  if (!raw) return [];
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return [];
  }
  if (!Array.isArray(data)) return [];
  const projects: SavedProject[] = [];
  for (const entry of data) {
    if (!isRecord(entry)) continue;
    if (typeof entry.id !== "string" || !entry.id) continue;
    if (typeof entry.photo !== "string" || !entry.photo) continue;
    if (typeof entry.result !== "string" || !entry.result) continue;
    const items = Array.isArray(entry.items)
      ? entry.items.map(cleanItem).filter((i): i is SavedItem => i !== null)
      : [];
    const hotspots = Array.isArray(entry.hotspots)
      ? entry.hotspots.map(cleanHotspot).filter((h): h is SavedHotspot => h !== null)
      : [];
    projects.push({
      id: entry.id,
      createdAt: typeof entry.createdAt === "string" ? entry.createdAt : "",
      title: typeof entry.title === "string" && entry.title ? entry.title : "Saved room",
      style: typeof entry.style === "string" ? entry.style : "",
      roomType: typeof entry.roomType === "string" ? entry.roomType : "",
      budget: typeof entry.budget === "number" && Number.isFinite(entry.budget) ? entry.budget : 0,
      country: entry.country === "US" ? "US" : "CA",
      photo: entry.photo,
      result: entry.result,
      items: items.sort((a, b) => a.n - b.n),
      hotspots,
    });
  }
  return projects.slice(0, MAX_SAVED_PROJECTS);
}

export function loadSavedProjects(accountId: string): SavedProject[] {
  try {
    return parseSavedProjects(localStorage.getItem(savedProjectsKey(accountId)));
  } catch {
    return [];
  }
}

// Returns the stored list, newest first. Throws when this device has no
// room left, so the caller can say so plainly instead of pretending the
// project was saved.
export function storeSavedProjects(
  accountId: string,
  projects: SavedProject[]
): SavedProject[] {
  const trimmed = projects.slice(0, MAX_SAVED_PROJECTS);
  localStorage.setItem(savedProjectsKey(accountId), JSON.stringify(trimmed));
  return trimmed;
}

export function moneyText(price: number | undefined, currency: string | undefined): string {
  if (price === undefined) return "Price on the store page";
  const code = currency === "USD" ? "USD" : "CAD";
  try {
    return new Intl.NumberFormat(code === "CAD" ? "en-CA" : "en-US", {
      style: "currency",
      currency: code,
    }).format(price);
  } catch {
    return `${price.toFixed(2)} ${code}`;
  }
}

export type ShoppingListMeta = {
  title: string;
  style: string;
  roomType: string;
  budget: number;
  country: "CA" | "US";
};

// Plain text shopping list. Only real catalogue details are printed. A
// piece whose store details could not be loaded keeps its real product
// name and says the price is on the store page. No price is ever guessed.
export function shoppingListText(meta: ShoppingListMeta, items: SavedItem[]): string {
  const currency = meta.country === "CA" ? "CAD" : "USD";
  const lines: string[] = [
    `PictureMyRoom shopping list`,
    meta.title,
    `Style: ${meta.style}`,
    `Room: ${meta.roomType}`,
    `Your room budget: ${moneyText(meta.budget, currency)}`,
    "",
  ];
  let total = 0;
  let priced = 0;
  for (const item of [...items].sort((a, b) => a.n - b.n)) {
    lines.push(`${item.n}. ${item.piece}: ${item.name} (${item.claim === "exact" ? "exact product" : "closest real match, not exact"})`);
    if (item.retailer) lines.push(`   Sold by ${item.retailer}`);
    lines.push(`   ${moneyText(item.price, item.currency ?? currency)}`);
    if (item.url) lines.push(`   ${item.url}`);
    if (item.price !== undefined) {
      total += item.price;
      priced += 1;
    }
  }
  lines.push("");
  if (priced === items.length && items.length > 0) {
    lines.push(`Total for the ${items.length} pieces above: ${moneyText(total, currency)}`);
  } else if (priced > 0) {
    lines.push(
      `Total for the ${priced} priced pieces above: ${moneyText(total, currency)}. The rest show their price on the store page.`
    );
  }
  lines.push("The store page shows the final price when you buy.");
  return lines.join("\n") + "\n";
}

function csvCell(value: string): string {
  return `"${value.replace(/"/g, '""')}"`;
}

export function shoppingListCsv(meta: ShoppingListMeta, items: SavedItem[]): string {
  const currency = meta.country === "CA" ? "CAD" : "USD";
  const rows: string[][] = [
    ["Number", "Piece", "Product", "Match", "Store", "Price", "Currency", "Link"],
  ];
  for (const item of [...items].sort((a, b) => a.n - b.n)) {
    rows.push([
      String(item.n),
      item.piece,
      item.name,
      item.claim === "exact" ? "Exact product" : "Closest real match",
      item.retailer ?? "",
      item.price !== undefined ? item.price.toFixed(2) : "",
      item.price !== undefined ? (item.currency ?? currency) : "",
      item.url ?? "",
    ]);
  }
  return rows.map((row) => row.map(csvCell).join(",")).join("\r\n") + "\r\n";
}

export function downloadFileName(title: string, suffix: string): string {
  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  return `picturemyroom-${slug || "room"}-${suffix}`;
}
