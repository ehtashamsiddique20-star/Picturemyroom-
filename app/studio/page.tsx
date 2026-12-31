"use client";
import { useEffect, useRef, useState } from "react";
import { createClient } from "@supabase/supabase-js";
import SavedProjects from "./SavedProjects";
import type { SavedProject } from "./saved-projects";
import {
  canonicalPicks,
  exactFirstIsHonest,
  forcedContextKey,
  picksRecord,
  reconcileHotspots,
  settingsFingerprint,
  type DesignSettings,
} from "../design-state";
import {
  LOADING_HEADLINE,
  formatElapsed,
  loadingReassurance,
  loadingStageIndex,
  visibleLoadingStages,
  type LoadingStage,
} from "../loading-progress";

const STYLES = [
  "Warm Minimalist", "South Asian", "Modern", "Scandinavian", "Boho",
  "Farmhouse", "Mid Century Modern", "Coastal", "Industrial",
  "Modern Minimalist", "Contemporary", "Luxury", "Traditional", "Budget-friendly",
];

// The pieces a visitor can shop from their design. Tapping a piece opens the
// stores' own search pages for that piece in the chosen style. These are real store
// pages with the store's real prices. We never invent a product or a price.
const PIECES = [
  "Sofa", "Armchair", "Coffee table", "Side table", "Rug",
  "Floor lamp", "Table lamp", "Wall art", "Curtains", "Bookshelf",
  "Plant", "TV stand",
];

type Hotspot = {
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

type MatchProduct = {
  id: string;
  piece?: string;
  colour?: string;
  name: string;
  brand: string;
  price: number;
  currency: string;
  retailer: string;
  image: string;
  url: string;
  look: string;
  matchLabel: string;
};

type Usage = {
  plan: string;
  limit: number | null;
  used: number;
  remaining: number | null;
  globalCap: number;
  globalUsed: number;
  resets: string;
  owner?: boolean;
  signedIn?: boolean;
};

function deviceId(): string {
  try {
    let id = localStorage.getItem("pmr.deviceId") || "";
    if (!/^[A-Za-z0-9_-]{16,80}$/.test(id)) {
      id = crypto.randomUUID().replace(/-/g, "");
      localStorage.setItem("pmr.deviceId", id);
    }
    return id;
  } catch {
    return "browser-device-unknown";
  }
}

async function authHeaders(): Promise<Record<string, string>> {
  try {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!url || !key) return {};
    const sb = createClient(url, key);
    const { data } = await sb.auth.getSession();
    return data.session?.access_token
      ? { Authorization: `Bearer ${data.session.access_token}` }
      : {};
  } catch {
    return {};
  }
}

type PlanPick = {
  n?: number;
  piece: string;
  productId: string;
  name: string;
  look: string;
  colour?: string;
  claim?: "exact" | "closest";
  styleScore?: number;
};

const ROOM_TYPES = [
  "Living room", "Bedroom", "Kitchen", "Dining room",
  "Home office", "Kids' room", "Other room",
];

type Country = "CA" | "US";

function usedLinks(piece: string) {
  const item = encodeURIComponent(piece.toLowerCase());
  return [
    { name: "Facebook Marketplace", url: `https://www.facebook.com/marketplace/search/?query=${item}` },
  ];
}

// Shrink the photo before it is sent: full-size phone photos are several MB,
// and the server rejects requests over ~4.5 MB. A 1280px JPEG keeps room
// detail for identity and geometry while avoiding a multi-megabyte upload.
// Smaller inputs were not chosen because they can blur the room edges and
// product scale cues the model needs.
function shrinkPhoto(file: File): Promise<string> {
  return new Promise((resolve) => {
    const raw = new FileReader();
    raw.onload = () => {
      const rawUrl = raw.result as string;
      const img = new Image();
      img.onload = () => {
        try {
          const max = 1280;
          const scale = Math.min(1, max / Math.max(img.width, img.height));
          if (scale === 1 && file.type === "image/jpeg" && file.size < 400000)
            return resolve(rawUrl);
          const canvas = document.createElement("canvas");
          canvas.width = Math.round(img.width * scale);
          canvas.height = Math.round(img.height * scale);
          const ctx = canvas.getContext("2d");
          if (!ctx) return resolve(rawUrl);
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          resolve(canvas.toDataURL("image/jpeg", 0.84));
        } catch {
          resolve(rawUrl);
        }
      };
      img.onerror = () => resolve(rawUrl);
      img.src = rawUrl;
    };
    raw.onerror = () => resolve("");
    raw.readAsDataURL(file);
  });
}

// Average colour of the pictured item, from the box the detector found for
// it on the design picture. Used to rank real products by colour. Returns
// null when the box is missing or the picture cannot be read (for example
// if the image host blocks canvas access); matching still works without it.
function averageColour(imageUrl: string, h: Hotspot): Promise<string | null> {
  return new Promise((resolve) => {
    try {
      if (h.bx === undefined || h.by === undefined || !h.bw || !h.bh)
        return resolve(null);
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => {
        try {
          const sx = (h.bx! / 100) * img.naturalWidth;
          const sy = (h.by! / 100) * img.naturalHeight;
          const sw = Math.max(1, (h.bw! / 100) * img.naturalWidth);
          const sh = Math.max(1, (h.bh! / 100) * img.naturalHeight);
          const canvas = document.createElement("canvas");
          canvas.width = 24;
          canvas.height = 24;
          const ctx = canvas.getContext("2d");
          if (!ctx) return resolve(null);
          ctx.drawImage(img, sx, sy, sw, sh, 0, 0, 24, 24);
          const data = ctx.getImageData(0, 0, 24, 24).data;
          let r = 0, g = 0, b = 0, count = 0;
          for (let i = 0; i < data.length; i += 4) {
            r += data[i];
            g += data[i + 1];
            b += data[i + 2];
            count++;
          }
          if (!count) return resolve(null);
          const hex = (v: number) => Math.round(v).toString(16).padStart(2, "0");
          resolve(`#${hex(r / count)}${hex(g / count)}${hex(b / count)}`);
        } catch {
          resolve(null);
        }
      };
      img.onerror = () => resolve(null);
      img.src = imageUrl;
    } catch {
      resolve(null);
    }
  });
}

export default function Studio() {
  const [photo, setPhoto] = useState<string | null>(null);
  const [style, setStyle] = useState(STYLES[0]);
  const [budget, setBudget] = useState<number>(1000);
  const [result, setResult] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [secs, setSecs] = useState(0);
  const [loadStage, setLoadStage] = useState<LoadingStage>("planning");
  const [exactPlacement, setExactPlacement] = useState(false);
  const [piece, setPiece] = useState(PIECES[0]);
  const [keep, setKeep] = useState("");
  const [remove, setRemove] = useState("");
  const [country, setCountry] = useState<Country>("CA");
  const [roomType, setRoomType] = useState(ROOM_TYPES[0]);
  const [notes, setNotes] = useState("");
  const [colours, setColours] = useState("");
  const [dimL, setDimL] = useState("");
  const [dimW, setDimW] = useState("");
  const [dimH, setDimH] = useState("");
  const [smallRoom, setSmallRoom] = useState(false);
  const [hotspots, setHotspots] = useState<Hotspot[]>([]);
  const [buyOpen, setBuyOpen] = useState(false);
  const [matches, setMatches] = useState<MatchProduct[]>([]);
  const [matchLoading, setMatchLoading] = useState(false);
  const [matchDone, setMatchDone] = useState(false);
  const [planPicks, setPlanPicks] = useState<Record<string, PlanPick>>({});
  const [forcedPicks, setForcedPicks] = useState<Record<string, MatchProduct>>({});
  const [matchStyle, setMatchStyle] = useState(STYLES[0]);
  const [usage, setUsage] = useState<Usage | null>(null);
  // The style of the design currently on screen, and the style being
  // generated when the visitor switches style in place. Keeping these
  // separate means a failed switch never relabels the design they see.
  const [resultStyle, setResultStyle] = useState<string | null>(null);
  const [pendingStyle, setPendingStyle] = useState<string | null>(null);
  const [photoDims, setPhotoDims] = useState<{ w: number; h: number }>({ w: 0, h: 0 });
  const [marking, setMarking] = useState(false);
  const [markFailed, setMarkFailed] = useState(false);
  const [resultDims, setResultDims] = useState<{ w: number; h: number }>({ w: 0, h: 0 });
  const [embeddedCount, setEmbeddedCount] = useState<number | null>(null);
  // Signed in account, used to key saved projects on this device.
  const [account, setAccount] = useState<{ id: string; email: string } | null>(null);
  // One finished design has one settings fingerprint. Changing any
  // option after a design marks that design as previous settings
  // instead of silently mixing new options with old picks and numbers.
  const [resultFingerprint, setResultFingerprint] = useState<string | null>(null);
  const [forcedContext, setForcedContext] = useState<string | null>(null);
  const runToken = useRef(0);
  const markToken = useRef(0);
  const matchToken = useRef(0);
  // Identical style, country, budget and room plans are deterministic
  // for this catalogue. Reuse them on retries and style switches.
  const planCache = useRef(new Map<string, PlanPick[]>());

  function currentSettings(styleOverride?: string): DesignSettings {
    return {
      photoKey: photo ? `${photo.length}:${photo.slice(-48)}` : "",
      style: styleOverride ?? style,
      budget,
      country,
      roomType,
      keep,
      remove,
      notes,
      colours,
      dimensions: `${dimL}x${dimW}x${dimH}`,
      smallRoom,
    };
  }

  // Any option change invalidates in flight marking and matching, and
  // closes the buy panel so a previous design product can never sit
  // under a new piece heading. Style, budget, room and country also
  // clear forced replacements from the old settings.
  function optionChanged(clearForced: boolean) {
    markToken.current += 1;
    matchToken.current += 1;
    setMarking(false);
    setBuyOpen(false);
    setMatches([]);
    setMatchDone(false);
    setMatchLoading(false);
    if (clearForced) {
      setForcedPicks({});
      setForcedContext(null);
    }
  }

  useEffect(() => {
    (async () => {
      try {
        const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
        const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
        if (url && key) {
          const { data } = await createClient(url, key).auth.getSession();
          if (data.session?.user?.id && data.session.user.email) {
            setAccount({ id: data.session.user.id, email: data.session.user.email });
          }
        }
      } catch {
        // Saved projects simply stay hidden until sign in is known.
      }
      try {
        const headers = { ...(await authHeaders()), "x-device-id": deviceId() };
        const res = await fetch("/api/usage", { headers });
        const data = await res.json();
        if (data?.usage) setUsage(data.usage);
      } catch {
        // The server still enforces every limit before a design starts.
      }
    })();
  }, []);
  const timer = useRef<any>(null);

  // Leaving during a design can lose the result the visitor is waiting
  // for. Browsers show their own standard warning for beforeunload.
  useEffect(() => {
    if (!busy && !marking) return;
    const warnBeforeLeaving = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warnBeforeLeaving);
    return () => window.removeEventListener("beforeunload", warnBeforeLeaving);
  }, [busy, marking]);

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    const url = await shrinkPhoto(f);
    if (url) {
      const probe = new Image();
      probe.onload = () => setPhotoDims({ w: probe.naturalWidth, h: probe.naturalHeight });
      probe.src = url;
      runToken.current += 1; optionChanged(true);
      setPhoto(url); setResult(null); setResultDims({ w: 0, h: 0 }); setResultStyle(null); setResultFingerprint(null); setError(null); setHotspots([]); setPlanPicks({}); setPiece(PIECES[0]); setMatchStyle(style); }
  }

  // Marking numbers is a separate step after the design arrives, with
  // its own time budget. It never uses a design from the allowance, so
  // it can be retried freely if numbers are missing. Seedream results
  // are large pictures and the first marking pass can come back empty
  // when the detection queue is slow, so one automatic retry runs
  // before the visitor is asked to tap anything. Results merge by
  // piece, so a retry can only add numbers, never lose one already
  // marked. Tash, 2026-12-30: exact products, no numbers on picture.
  async function markNumbers(image: string, picks: PlanPick[], w: number, h: number, token = ++markToken.current) {
    setLoadStage("marking");
    const markingStartedAt = Date.now();
    picks = canonicalPicks(picks);
    if (!picks.length) return;
    setMarking(true);
    setMarkFailed(false);
    // The render response does not always carry dimensions. Read them
    // from the picture itself so box parsing knows the real canvas,
    // including on the free retry, which used to send 0 by 0.
    if (!w || !h) {
      const dims = await new Promise<{ w: number; h: number }>((resolve) => {
        const probe = new Image();
        const done = () => resolve({ w: probe.naturalWidth || 0, h: probe.naturalHeight || 0 });
        probe.onload = done;
        probe.onerror = () => resolve({ w: 0, h: 0 });
        probe.src = image;
        setTimeout(() => resolve({ w: probe.naturalWidth || 0, h: probe.naturalHeight || 0 }), 5000);
      });
      w = dims.w;
      h = dims.h;
    }
    if (token !== markToken.current) return;
    if (w && h) setResultDims({ w, h });
    const byPiece = new Map<string, Hotspot>();
    try {
      for (let attempt = 0; attempt < 2; attempt++) {
        if (attempt > 0) await new Promise((r) => setTimeout(r, 400));
        try {
          const res = await fetch("/api/detect", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ imageUrl: image, picks, imageWidth: w, imageHeight: h }),
          });
          const data = await res.json().catch(() => null);
          if (token !== markToken.current) return;
          const hs: Hotspot[] = reconcileHotspots(
            Array.isArray(data?.hotspots) ? data.hotspots : [],
            picks
          );
          for (const spot of hs) byPiece.set(spot.piece, spot);
          if (byPiece.size >= picks.length) break;
        } catch {
          // The automatic retry below covers a dropped request.
        }
      }
      if (token !== markToken.current) return;
      const merged = reconcileHotspots(Array.from(byPiece.values()), picks);
      if (merged.length) {
        setHotspots((current) =>
          reconcileHotspots([...reconcileHotspots(current, picks), ...merged], picks)
        );
        setPiece(merged[0].piece);
        setMarkFailed(merged.length < picks.length);
      } else {
        setMarkFailed(true);
      }
    } finally {
      if (token === markToken.current) {
        setMarking(false);
        console.info(
          `[timing] stage=marking totalMs=${Date.now() - markingStartedAt} picks=${picks.length}`
        );
      }
    }
  }

  // Load real products that look like the pictured piece. When the tap came
  // from a number on the picture, the item's average colour is read from the
  // picture first and sent along so the closest colours rank first. The
  // product the design was built around for the piece is sent as pickId so
  // it comes first, labelled "The one in your design". A style chosen in
  // the Change this item area overrides the design style; in that case no
  // pick is forced, because the pick belongs to the design's own style.
  async function loadMatches(forPiece: string, hotspot?: Hotspot, pickId?: string, styleOverride?: string) {
    const token = ++matchToken.current;
    setMatchLoading(true);
    setMatches([]);
    setMatchDone(false);
    let colour: string | null = null;
    if (hotspot && result) colour = await averageColour(result, hotspot);
    const effectiveStyle = styleOverride ?? resultStyle ?? style;
    // The planned product always goes first, including when another style
    // is being browsed for alternatives. The number, the chip and the
    // product sheet must all point at the same product.
    const usePick =
      pickId ?? hotspot?.productId ?? forcedPicks[forPiece]?.id ?? planPicks[forPiece]?.productId;
    const useClaim = planPicks[forPiece]?.claim ?? "closest";
    try {
      const res = await fetch("/api/match", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ piece: forPiece, style: effectiveStyle, country, colour, pickId: usePick, claim: useClaim }),
      });
      const data = await res.json();
      if (token !== matchToken.current) return;
      let products: MatchProduct[] = Array.isArray(data?.products) ? data.products : [];
      // Never claim exact for a stale or wrong first product. Move the
      // planned product first when present, otherwise relabel honestly.
      if (usePick && products.length && !exactFirstIsHonest(products, usePick, useClaim)) {
        const exact = products.find((product) => product.id === usePick);
        products = exact
          ? [
              { ...exact, matchLabel: useClaim === "closest" ? "Closest real match" : "The one in your design" },
              ...products
                .filter((product) => product.id !== usePick)
                .map((product) => ({ ...product, matchLabel: "Similar alternative" })),
            ]
          : products.map((product, index) => ({
              ...product,
              matchLabel: index === 0 ? "Closest match" : "Similar alternative",
            }));
      }
      setMatches(products);
      // The server treats the planned product as authoritative. If its
      // category differs from the tapped label, follow the product so the
      // heading, sheet and redesign action stay on the same item.
      if (typeof data?.piece === "string" && data.piece && data.piece !== forPiece) {
        setPiece(data.piece);
      }
    } catch {
      if (token === matchToken.current) setMatches([]);
    } finally {
      if (token === matchToken.current) {
        setMatchLoading(false);
        setMatchDone(true);
      }
    }
  }

  function openBuyPanel() {
    setBuyOpen(true);
    setTimeout(() => document.getElementById("buypanel")?.scrollIntoView({ behavior: "smooth", block: "nearest" }), 80);
  }

  async function generate() {
    await runDesign();
  }

  // Build a design around real catalogue products. The plan step runs
  // first and preselects one real product per piece; any product the
  // visitor has forced for a piece (Redesign with this one) replaces the
  // plan pick for that piece. The picks travel with the render request so
  // the picture is drawn around products that can actually be bought.
  // One design run. styleOverride is how switching style after a design
  // works: the same photo and every setting stay exactly as they are and
  // only the style changes, in place. The current design stays on screen
  // while the new one is made, and stays if the new one fails.
  async function runDesign(opts?: {
    styleOverride?: string;
    forced?: { piece: string; product: MatchProduct };
    engine?: "nano-banana-pro" | "bria-exact";
  }) {
    if (!photo || busy) return;
    const forced = opts?.forced;
    const effectiveStyle = opts?.styleOverride ?? style;
    const snapshot = currentSettings(effectiveStyle);
    const snapshotFingerprint = settingsFingerprint(snapshot);
    const snapshotForcedContext = forcedContextKey(snapshot);
    const token = ++runToken.current;
    markToken.current += 1;
    matchToken.current += 1;
    setBuyOpen(false);
    setMatches([]);
    setMatchDone(false);
    const switching = Boolean(result);
    setBusy(true); setError(null); setSecs(0); setExactPlacement(opts?.engine === "bria-exact"); setLoadStage("planning");
    setPendingStyle(effectiveStyle);
    if (!switching) { setHotspots([]); setBuyOpen(false); setMatches([]); setMatchDone(false); }
    const t0 = Date.now();
    timer.current = setInterval(() => setSecs(Math.floor((Date.now() - t0) / 1000)), 500);
    try {
      const currency = country === "CA" ? "CAD" : "USD";
      const dims =
        dimL.trim() && dimW.trim()
          ? `The room is about ${dimL.trim()} ft long by ${dimW.trim()} ft wide` +
            (dimH.trim() ? ` with a ${dimH.trim()} ft ceiling` : "") +
            `, so keep the furniture proportions realistic for that size. `
          : "";
      const prompt =
        `Edit this exact photo of this exact ${roomType.toLowerCase()}. Keep the same room, the same walls, ` +
        `windows, doors, ceiling, floor outline, camera angle, perspective and light direction. ` +
        `Replace the movable furniture and decor with the planned pieces. Use ${effectiveStyle} only for walls, floor finish, lighting mood, plants, cushions and non shoppable styling. Never change an exact planned product shape, colour, material or pattern for style. Change only the wall colour and finish, ` +
        `the floor finish and the curtains on the existing windows. Do not move or resize any window or door, ` +
        `do not change the room shape and do not show a different room. ` +
        `Total furnishing cost around $${budget} ${currency}. ` +
        dims +
        (notes.trim() ? `About this room and what the owner wants: ${notes.trim()}. ` : "") +
        (keep.trim() ? `Keep these existing items exactly as they are, unchanged: ${keep.trim()}. ` : "") +
        (remove.trim() ? `Remove these items completely, they must not appear: ${remove.trim()}. ` : "") +
        (colours.trim() ? `Colour preferences: ${colours.trim()}. ` : "") +
        (smallRoom ? `This is a small room / rental: choose space-saving, multi-use pieces, and make no permanent changes. ` : "") +
        `Finish the room surfaces and non shoppable styling in the ${effectiveStyle} look with lighting, cushions, textiles and a plant, without changing any exact planned product, ` +
        `in the same natural light as the photo. Photorealistic, same viewpoint as the uploaded photo.`;
      let picks: PlanPick[] = [];
      // Owner Exact Pro test reuses the current design picks when the
      // photo and settings are unchanged, so Seedream and Nano are
      // compared on the same products. Otherwise it plans normally
      // from the same photo and settings shown on screen.
      const reuseCurrentPicks =
        (opts?.engine === "nano-banana-pro" || opts?.engine === "bria-exact") &&
        resultFingerprint === snapshotFingerprint &&
        Object.keys(planPicks).length > 0;
      const planStartedAt = Date.now();
      // Session lookup and catalogue planning are independent. Start
      // both together so auth does not add a serial wait before render.
      const authPromise = authHeaders();
      if (reuseCurrentPicks) {
        picks = canonicalPicks(Object.values(planPicks));
      } else {
        const planCacheKey = `${effectiveStyle}|${country}|${budget}|${roomType}`;
        const cachedPicks = planCache.current.get(planCacheKey);
        if (cachedPicks) {
          picks = cachedPicks.map((pick) => ({ ...pick }));
        } else {
          try {
            const planRes = await fetch("/api/plan", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ style: effectiveStyle, country, budget, roomType }),
            });
            const planData = await planRes.json();
            if (Array.isArray(planData?.picks)) {
              picks = planData.picks;
              planCache.current.set(planCacheKey, picks.map((pick) => ({ ...pick })));
            }
          } catch {
            picks = [];
          }
        }
      }
      console.info(
        `[timing] stage=planning totalMs=${Date.now() - planStartedAt} picks=${picks.length}`
      );
      // Forced replacements only carry inside the exact settings
      // they were chosen under. A style switch starts clean, so an
      // old style product can never fight the new style plan.
      const carryForced =
        forcedContext === snapshotForcedContext &&
        (!opts?.styleOverride || opts.styleOverride === resultStyle);
      const mergedForced: Record<string, MatchProduct> = {
        ...(carryForced ? forcedPicks : {}),
        ...(forced ? { [forced.piece]: forced.product } : {}),
      };
      // Plan picks and forced picks are only committed on success, so a
      // failed switch keeps the old design and its products together.
      const byPiece = new Map<string, PlanPick>();
      for (const p of picks) byPiece.set(p.piece, p);
      for (const [pc, prod] of Object.entries(mergedForced)) {
        byPiece.set(pc, { piece: pc, productId: prod.id, name: prod.name, look: prod.look, colour: prod.colour, claim: "closest" });
      }
      picks = canonicalPicks(Array.from(byPiece.values()));
      setLoadStage(opts?.engine === "bria-exact" ? "placing" : "designing");

      const renderStartedAt = Date.now();
      const res = await fetch("/api/render", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(await authPromise) },
        body: JSON.stringify({ prompt, imageUrl: photo, picks, deviceId: deviceId(), style: effectiveStyle, roomType, budget, currency, photoWidth: photoDims.w, photoHeight: photoDims.h, detect: false, ...(opts?.engine && usage?.owner ? { engine: opts.engine } : {}) }),
      });
      // Read as text first: some failures (e.g. photo too large) come back as
      // plain text, and parsing them as JSON is what produced the old
      // "Unexpected token ... is not valid JSON" message.
      const text = await res.text();
      let data: any = null;
      try { data = JSON.parse(text); } catch { /* not JSON, handled below */ }
      if (data?.usage) setUsage(data.usage);
      if (!res.ok) {
        if (res.status === 413)
          throw new Error("That photo is too large. Please try a different photo.");
        throw new Error((data && data.error) || "The design could not be made. Please try again.");
      }
      if (!data || !data.image)
        throw new Error("The design could not be made. Please try again.");
      if (token !== runToken.current) return;
      setLoadStage(data.renderMode === "bria-exact" ? "finishing" : "marking");
      // Number and shop only from picks the server accepted and
      // rendered around. Requested picks the server dropped lose
      // their number instead of opening a product not in the picture.
      const accepted: PlanPick[] = canonicalPicks(
        Array.isArray(data.acceptedPicks) && data.acceptedPicks.length
          ? data.acceptedPicks
          : picks
      );
      const pickMap = picksRecord(accepted);
      setResult(data.image);
      setEmbeddedCount(typeof data.embeddedCount === "number" ? data.embeddedCount : null);
      setResultDims({ w: Number(data.imageWidth) || 0, h: Number(data.imageHeight) || 0 });
      setResultStyle(effectiveStyle);
      setStyle(effectiveStyle);
      setMatchStyle(effectiveStyle);
      setPlanPicks(pickMap);
      setResultFingerprint(snapshotFingerprint);
      setForcedPicks(mergedForced);
      setForcedContext(Object.keys(mergedForced).length ? snapshotForcedContext : null);
      setBuyOpen(false); setMatches([]); setMatchDone(false);
      const hs: Hotspot[] = reconcileHotspots(
        Array.isArray(data.hotspots) ? data.hotspots : [],
        accepted
      );
      setHotspots(hs);
      if (hs.length) setPiece(hs[0].piece);
      else if (accepted.length) setPiece(accepted[0].piece);
      console.info(
        `[timing] stage=image-shown renderMs=${Date.now() - renderStartedAt} ` +
          `totalMs=${Date.now() - t0} mode=${data.renderMode || "unknown"}`
      );
      setLoadStage("finishing");
      if (forced) {
        // Show the forced product first for its piece in the buy panel.
        setPiece(forced.piece);
        setMatchStyle(effectiveStyle);
        openBuyPanel();
        loadMatches(forced.piece, undefined, forced.product.id);
      }
      // The design is already on screen. Number marking continues in
      // the background and must not keep the whole Studio busy. Bria
      // numbers come from placement coordinates, so Florence never
      // runs over a Bria result and cannot drift a dot.
      if (data.renderMode === "bria-exact") {
        setMarkFailed(hs.length < accepted.length);
      } else {
        void markNumbers(
          data.image,
          accepted,
          Number(data.imageWidth) || 0,
          Number(data.imageHeight) || 0
        );
      }
    } catch (e: any) {
      if (token === runToken.current)
        setError(e.message || "Something went wrong. Please try again.");
    } finally {
      if (token === runToken.current) {
        clearInterval(timer.current);
        setBusy(false);
        setPendingStyle(null);
      }
    }
  }

  // Reopen a project saved on this device. The photo, design, numbers
  // and planned products all come back together, so the same numbers
  // still open the same exact products and the room can be redesigned.
  function openSavedProject(project: SavedProject) {
    if (busy) return;
    runToken.current += 1;
    optionChanged(true);
    const picks: Record<string, PlanPick> = {};
    for (const item of project.items) {
      picks[item.piece] = { piece: item.piece, productId: item.productId, name: item.name, look: item.look ?? "", colour: item.colour, claim: item.claim ?? "closest" };
    }
    setPhoto(project.photo);
    setResult(project.result);
    setResultStyle(project.style || null);
    if (project.style) {
      setStyle(project.style);
      setMatchStyle(project.style);
    }
    if (project.roomType) setRoomType(project.roomType);
    if (project.budget > 0) setBudget(project.budget);
    setCountry(project.country);
    const canonical = picksRecord(Object.values(picks));
    setPlanPicks(canonical);
    setHotspots(reconcileHotspots(project.hotspots, Object.values(canonical)));
    setResultFingerprint(
      settingsFingerprint({
        photoKey: `${project.photo.length}:${project.photo.slice(-48)}`,
        style: project.style || style,
        budget: project.budget,
        country: project.country,
        roomType: project.roomType || roomType,
        keep,
        remove,
        notes,
        colours,
        dimensions: `${dimL}x${dimW}x${dimH}`,
        smallRoom,
      })
    );
    const probe = new Image();
    probe.onload = () => setPhotoDims({ w: probe.naturalWidth, h: probe.naturalHeight });
    probe.src = project.photo;
    setResultDims({ w: 0, h: 0 });
    setEmbeddedCount(null);
    setBuyOpen(false);
    setMatches([]);
    setMatchDone(false);
    setError(null);
    const first = Object.values(canonical).sort((a, b) => (a.n ?? 0) - (b.n ?? 0))[0];
    if (first) setPiece(first.piece);
    setTimeout(
      () => document.getElementById("shop")?.scrollIntoView({ behavior: "smooth", block: "start" }),
      80
    );
  }

  const chipStyle = (active: boolean): React.CSSProperties => ({
    padding: "12px 18px",
    borderRadius: 999,
    border: active ? "2px solid #96500f" : "2px solid rgba(59,35,20,.22)",
    background: active ? "#f4ecdd" : "#ffffff",
    fontWeight: 700,
    fontSize: 16,
    cursor: "pointer",
  });

  const storeBtn: React.CSSProperties = {
    display: "inline-block",
    padding: "12px 20px",
    borderRadius: 12,
    background: "#3b2314",
    color: "#ffffff",
    fontWeight: 700,
    textDecoration: "none",
  };

  const usedBtn: React.CSSProperties = {
    display: "inline-block",
    padding: "12px 20px",
    borderRadius: 12,
    background: "#ffffff",
    color: "#3b2314",
    border: "2px solid #3b2314",
    fontWeight: 700,
    textDecoration: "none",
  };

  const shoppingPieces = canonicalPicks(Object.values(planPicks)).map((pick) => pick.piece);
  const numberForPiece = (pc: string) => planPicks[pc]?.n ?? shoppingPieces.indexOf(pc) + 1;
  const designStale =
    Boolean(result && resultFingerprint) &&
    settingsFingerprint(currentSettings()) !== resultFingerprint;
  const locatedCount = shoppingPieces.filter((pc) =>
    hotspots.some((spot) => spot.piece === pc)
  ).length;

  const loadingPanel = busy ? (
    <div className="design-loading" role="status" aria-live="polite" aria-label="Your design is being made">
      <strong>{LOADING_HEADLINE}</strong>
      <span className="design-loading-time">Time so far: {formatElapsed(secs)}</span>
      <ol className="design-loading-steps">
        {visibleLoadingStages(exactPlacement).map((stage, index) => {
          const activeIndex = loadingStageIndex(loadStage, exactPlacement);
          const state = index < activeIndex ? "done" : index === activeIndex ? "current" : "next";
          return (
            <li key={stage.id} className={state} aria-current={state === "current" ? "step" : undefined}>
              <span aria-hidden="true">{state === "done" ? "✓" : index + 1}</span>{stage.label}
            </li>
          );
        })}
      </ol>
      <span>{loadingReassurance(secs)}</span>
    </div>
  ) : null;

  return (
    <main className="wrap studio-wrap">
      <section className="studio-hero studio-hero-compact">
        <h1>Design Studio</h1>
        <p>Your first 5 designs are free. No account needed. Then 2 designs a week with a free account.</p>
        <ol className="studio-steps" aria-label="How it works">
          <li><span>1</span>Add photo</li>
          <li><span>2</span>Choose style and budget</li>
          <li><span>3</span>Create design</li>
        </ol>
      </section>
      <div className="panel studio-panel">
      <h2 className="studio-step-title"><span>1</span> Add your room photo <small>Required</small></h2>
      <div className="drop studio-drop">
        {photo ? <img src={photo} alt="Your uploaded room photo before redesign" /> : <p className="photo-required">Add a photo of your room to start.</p>}
        <div className="upload-actions">
          <label className="cta" style={{ cursor: "pointer" }}>
            Take a photo
            <input type="file" accept="image/*" capture="environment" hidden disabled={busy} onChange={onFile} />
          </label>
          <label className="cta btn-dark" style={{ cursor: "pointer" }}>
            Upload a photo
            <input type="file" accept="image/*" hidden disabled={busy} onChange={onFile} />
          </label>
        </div>
        <p className="photo-tips">Whole room. Good light. JPG or PNG.</p>
        <p className="photo-privacy">Your photo is used to make your design.</p>
      </div>

      <h2 className="studio-step-title"><span>2</span> Choose style and budget</h2>
      <label className="lbl" style={{ marginTop: 0 }}>Your country</label>
      <div className="country-actions" role="group" aria-label="Your country">
        <button disabled={busy} type="button" aria-pressed={country === "CA"} style={chipStyle(country === "CA")} onClick={() => { optionChanged(true); setCountry("CA"); }}>Canada (CAD)</button>
        <button disabled={busy} type="button" aria-pressed={country === "US"} style={chipStyle(country === "US")} onClick={() => { optionChanged(true); setCountry("US"); }}>United States (USD)</button>
      </div>

      <label className="lbl" htmlFor="studio-style">Choose a style</label>
      <select disabled={busy} id="studio-style" value={style} onChange={(e) => { optionChanged(true); setStyle(e.target.value); }}>
        {STYLES.map((s) => <option key={s}>{s}</option>)}
      </select>

      <label className="lbl" htmlFor="studio-room-type">Choose room type</label>
      <select disabled={busy} id="studio-room-type" value={roomType} onChange={(e) => { optionChanged(true); setRoomType(e.target.value); }}>
        {ROOM_TYPES.map((s) => <option key={s}>{s}</option>)}
      </select>

      <label className="lbl">Choose room budget (total, {country === "CA" ? "CAD" : "USD"})</label>
      <div className="budget-actions">
        {[500, 1000, 2000, 5000].map((amt) => (
          <button disabled={busy} key={amt} type="button" aria-pressed={budget === amt} style={chipStyle(budget === amt)} onClick={() => { optionChanged(true); setBudget(amt); }}>
            ${amt.toLocaleString()}
          </button>
        ))}
      </div>
      <label className="lbl" htmlFor="studio-custom-budget">Or enter your budget</label>
      <div className="budget-input">
        <span aria-hidden="true">$</span>
        <input disabled={busy} id="studio-custom-budget" type="number" min={100} step={50} value={budget} onChange={(e) => { optionChanged(true); setBudget(Number(e.target.value)); }} aria-label={`Custom budget amount in ${country === "CA" ? "Canadian dollars" : "US dollars"}`} />
        <strong>{country === "CA" ? "CAD" : "USD"}</strong>
      </div>

      <h2 className="studio-step-title"><span>3</span> Create your design</h2>
      <p className="optional-note">Details below are optional. Add only what matters to you.</p>

      <label className="lbl" htmlFor="studio-keep">Anything you want to KEEP, exactly as it is? <span className="optional-tag">Optional</span></label>
      <textarea disabled={busy} id="studio-keep" rows={2} value={keep} onChange={(e) => { optionChanged(false); setKeep(e.target.value); }} placeholder="Example: my sofa" />

      <label className="lbl" htmlFor="studio-remove">Anything you want REMOVED? <span className="optional-tag">Optional</span></label>
      <textarea disabled={busy} id="studio-remove" rows={2} value={remove} onChange={(e) => { optionChanged(false); setRemove(e.target.value); }} placeholder="Example: old TV" />

      <label className="lbl" htmlFor="studio-notes">Describe your room or what you want <span className="optional-tag">Optional</span></label>
      <textarea disabled={busy} id="studio-notes" rows={3} value={notes} onChange={(e) => { optionChanged(false); setNotes(e.target.value); }} placeholder="Example: reading corner" />

      <label className="lbl" htmlFor="studio-colours">Colours you love or want to avoid <span className="optional-tag">Optional</span></label>
      <textarea disabled={busy} id="studio-colours" rows={2} value={colours} onChange={(e) => { optionChanged(false); setColours(e.target.value); }} placeholder="Example: sage and cream" />

      <label className="lbl">Room size in feet <span className="optional-tag">Optional</span></label>
      <div className="room-size-actions">
        <label>Length (ft)<input type="number" min={0} value={dimL} onChange={(e) => { optionChanged(false); setDimL(e.target.value); }} disabled={busy} placeholder="12" aria-label="Room length in feet" /></label>
        <label>Width (ft)<input type="number" min={0} value={dimW} onChange={(e) => { optionChanged(false); setDimW(e.target.value); }} disabled={busy} placeholder="10" aria-label="Room width in feet" /></label>
        <label>Height (ft)<input type="number" min={0} value={dimH} onChange={(e) => { optionChanged(false); setDimH(e.target.value); }} disabled={busy} placeholder="8" aria-label="Room height in feet" /></label>
      </div>

      <label className="small-room-check">
        <input disabled={busy} type="checkbox" checked={smallRoom} onChange={(e) => { optionChanged(false); setSmallRoom(e.target.checked); }} />
        <span>Small room or rental friendly: space-saving pieces, no permanent changes</span>
      </label>

      {usage?.owner ? (
        <p role="status" className="usage-note">
          <strong>Owner testing. Unlimited designs.</strong> You have made {usage.used} owner {usage.used === 1 ? "design" : "designs"} today. Visitor limits do not apply to your signed in owner account.
        </p>
      ) : usage ? (
        <p role="status" className="usage-note">
          You have {usage.remaining} of {usage.limit} designs left on your {usage.plan} plan. {usage.resets}
          {usage.remaining === 0 ? <> <a href="/login">Sign in or create a free account</a> or <a href="/#plans">see Gold and Premium</a>.</> : null}
          {!usage.signedIn ? <> Owner testing? <a href="/login">Sign in with the owner account</a> for unlimited designs.</> : null}
        </p>
      ) : (
        <p className="usage-note">First 5 designs free. Then 2 designs a week with a free account. Owner testing? <a href="/login">Sign in with the owner account</a> for unlimited designs.</p>
      )}
      <div className="generate-area">
        {!photo && !busy && <p className="generate-help" role="status">Add a photo first to start.</p>}
        {photo && !busy && <p className="generate-help" role="status">Ready. Tap the button to create your design.</p>}
        <button className="cta generate-button" disabled={!photo || busy} onClick={generate} aria-describedby="generate-help-text">
          {busy ? "Designing…" : photo ? "Create my design free" : "Add a photo first"}
        </button>
        {usage?.owner ? (
          <button
            className="cta"
            type="button"
            disabled={!photo || busy}
            onClick={() => runDesign({ engine: "nano-banana-pro" })}
            style={{ marginTop: 12 }}
          >
            Exact Pro test · about US$0.15
          </button>
        ) : null}
        {usage?.owner ? (
          <button
            className="cta"
            type="button"
            disabled={!photo || busy}
            onClick={() => runDesign({ engine: "bria-exact" })}
            style={{ marginTop: 12 }}
          >
            Bria Exact test · about US$0.45
          </button>
        ) : null}
        <span id="generate-help-text" className="sr-only">{photo ? "Creates your design from your photo, style and budget." : "Add a photo first to start."}</span>
        {loadingPanel}
      </div>

      {error && (
        <div className="err" role="alert">
          {error}
          {!usage?.signedIn ? <> <a href="/login">Sign in</a> or <a href="/#plans">see plans</a>.</> : null}
        </div>
      )}

      </div>
      <SavedProjects
        account={account}
        current={
          result && photo
            ? {
                photo,
                result,
                style: resultStyle ?? style,
                roomType,
                budget,
                country,
                pieces: shoppingPieces.map((pc) => ({
                  n: numberForPiece(pc),
                  piece: pc,
                  productId: planPicks[pc].productId,
                  name: planPicks[pc].name,
                  look: planPicks[pc].look,
                  colour: planPicks[pc].colour,
                  claim: planPicks[pc].claim ?? "closest",
                })),
                hotspots,
              }
            : null
        }
        onOpen={openSavedProject}
      />
      {result && (
        <>
          {designStale && (
            <div className="err" role="status" style={{ marginTop: 26 }}>
              Settings changed. The design, numbers and products below are from your previous
              settings, so they still match each other. Tap Create my design free above, or tap a
              style below, to make a new design with the new settings.
            </div>
          )}
          <section className="panel" style={{ marginTop: 26 }} aria-label="Try another style">
            <h2 style={{ marginTop: 0 }}>Try another style, same photo</h2>
            <p style={{ color: "#7a6353", fontWeight: 600 }}>
              Tap a style and we redesign this same photo with your same budget and
              settings. No need to upload again or choose everything again.{" "}
              {usage?.owner
                ? "Owner testing is on, so style switching is unlimited for you."
                : `Each new style uses 1 design from your allowance.${usage ? ` You have ${usage.remaining} of ${usage.limit} designs left.` : ""}`}
            </p>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
              {STYLES.map((s) => {
                const isCurrent = (resultStyle ?? style) === s && !busy;
                const isPending = busy && pendingStyle === s;
                return (
                  <button
                    key={s}
                    type="button"
                    disabled={busy || isCurrent}
                    aria-pressed={isCurrent}
                    style={{
                      ...chipStyle(isCurrent || isPending),
                      minHeight: 52,
                      opacity: busy && !isPending ? 0.55 : 1,
                      cursor: busy || isCurrent ? "default" : "pointer",
                    }}
                    onClick={() => runDesign({ styleOverride: s })}
                  >
                    {isPending ? `Making ${s}…` : isCurrent ? `${s} (showing)` : s}
                  </button>
                );
              })}
            </div>
            {busy && (
              <p role="status" style={{ fontWeight: 700, marginTop: 14 }}>
                {LOADING_HEADLINE} Time so far: {formatElapsed(secs)}. Your
                current design stays here until the new one is ready.
              </p>
            )}
            {error && !busy && (
              <div className="err" role="alert" style={{ marginTop: 14 }}>
                {error} Your current design is still here. Tap a style above to try again.
                {!usage?.signedIn ? <> Or <a href="/login">sign in</a> or <a href="/#plans">see plans</a> for more designs.</> : null}
              </div>
            )}
          </section>
          <div className="row" style={{ marginTop: 26 }}>
            <figure><img src={photo!} alt="Your room before the AI redesign" style={{ width: "100%", borderRadius: 10 }} /><figcaption>Before</figcaption></figure>
            <figure>
              <div style={{ position: "relative" }}>
                <img src={result} alt="Your room after the AI redesign, with numbered shoppable items" style={{ width: "100%", borderRadius: 10, display: "block", opacity: busy ? 0.55 : 1 }} />
                {busy && (
                  <div role="status" style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", zIndex: 3 }}>
                    <span style={{ background: "#3b2314", color: "#ffffff", fontWeight: 800, padding: "14px 22px", borderRadius: 999 }}>
                      Making {pendingStyle}… {formatElapsed(secs)}
                    </span>
                  </div>
                )}
                {hotspots.map((h) => (
                  <button
                    key={h.n}
                    aria-label={`Shop number ${h.n}, the ${h.piece.toLowerCase()}`}
                    onClick={() => {
                      setPiece(h.piece);
                      setMatchStyle(resultStyle ?? style);
                      openBuyPanel();
                      loadMatches(h.piece, h);
                    }}
                    style={{
                      position: "absolute",
                      left: `${h.x}%`,
                      top: `${h.y}%`,
                      transform: "translate(-50%, -50%)",
                      width: 42,
                      height: 42,
                      padding: 0,
                      lineHeight: 1,
                      borderRadius: "50%",
                      border: "2px solid #ffffff",
                      background: "linear-gradient(150deg, #c8742a, #96500f)",
                      color: "#ffffff",
                      fontWeight: 800,
                      fontSize: 16,
                      cursor: "pointer",
                      boxShadow: "0 4px 14px rgba(11,16,32,.35)",
                      zIndex: 5,
                    }}
                  >
                    {h.n}
                  </button>
                ))}
              </div>
              <figcaption>
                After: {resultStyle ?? style}. Shop {shoppingPieces.length} pieces, numbers 1 to {shoppingPieces.length}.
                {embeddedCount !== null ? ` Bria embedded ${embeddedCount} of ${shoppingPieces.length} exact pieces.` : ""}
                {marking
                  ? " Marking the numbers on your picture now."
                  : locatedCount === shoppingPieces.length
                    ? " Every number is on the picture and in the list below. Tap a number to shop that piece. Exact and closest matches are labelled honestly."
                    : locatedCount === 0
                      ? " Numbers could not be marked on the picture yet. Your design and shopping list are ready below."
                      : ` ${locatedCount} of ${shoppingPieces.length} numbers are marked on the picture. Every piece keeps its number in the list below.`}
                {!marking && locatedCount < shoppingPieces.length && (
                  <>
                    {" "}
                    <button
                      type="button"
                      onClick={() => result && markNumbers(result, Object.values(planPicks), resultDims.w, resultDims.h)}
                      style={{ fontWeight: 800, color: "#96500f", background: "none", border: "none", textDecoration: "underline", cursor: "pointer", fontSize: 16, padding: 6 }}
                    >
                      Mark numbers again, free
                    </button>
                    {markFailed ? " Marking is free and never uses a design. Tap to try again." : ""}
                  </>
                )}
              </figcaption>
            </figure>
          </div>

          {buyOpen && (
            <section className="panel" id="buypanel" style={{ marginTop: 26 }}>
              <h2 style={{ marginTop: 0 }}>{numberForPiece(piece) > 0 ? `Number ${numberForPiece(piece)}: ` : ""}Buy the {piece.toLowerCase()}</h2>
              <p style={{ color: "#7a6353", fontWeight: 700, marginTop: 0 }}>
                {matches[0]?.matchLabel === "The one in your design"
                  ? "The first product is the exact one your design was built around. Anything after it is a similar alternative, not the same product."
                  : "This number opens the closest real catalogue match. It is not claimed as the exact pictured product. Similar alternatives follow it."}
              </p>
              {matchLoading && (
                <p style={{ color: "#7a6353", fontWeight: 600 }}>
                  Finding the exact product first, then similar alternatives.
                </p>
              )}
              {!matchLoading && matches.length > 0 && (
                <div style={{ display: "grid", gap: 14 }}>
                  {matches.map((m) => (
                    <article
                      key={m.id}
                      style={{
                        display: "flex",
                        gap: 14,
                        alignItems: "flex-start",
                        border: "2px solid rgba(59,35,20,.14)",
                        borderRadius: 14,
                        padding: 12,
                        background: "#ffffff",
                      }}
                    >
                      <img
                        src={m.image}
                        alt={`${m.name} product photo`}
                        style={{ width: 96, height: 96, objectFit: "cover", borderRadius: 10, flexShrink: 0 }}
                      />
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <p style={{ margin: "0 0 4px", fontWeight: 700 }}>{m.name}</p>
                        <p style={{ margin: "0 0 2px", fontWeight: 700, color: "#96500f" }}>
                          {m.matchLabel}
                        </p>
                        <p style={{ margin: "0 0 4px", color: "#7a6353", fontWeight: 600 }}>
                          Sold by {m.retailer}
                        </p>
                        <p style={{ margin: "0 0 10px", fontWeight: 800, fontSize: 18 }}>
                          {new Intl.NumberFormat(country === "CA" ? "en-CA" : "en-US", {
                            style: "currency",
                            currency: m.currency,
                          }).format(m.price)}
                        </p>
                        <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
                          <a href={m.url} target="_blank" rel="noopener noreferrer" style={storeBtn}>
                            Buy at {m.retailer}
                          </a>
                          <button
                            type="button"
                            style={{ ...usedBtn, cursor: "pointer" }}
                            onClick={() => runDesign({ forced: { piece: m.piece || piece, product: m } })}
                          >
                            Redesign with this one
                          </button>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              )}
              {!matchLoading && matchDone && matches.length === 0 && (
                <>
                  <p style={{ color: "#7a6353", fontWeight: 600 }}>
                    We do not have a real match for this piece in the catalogue yet. We would rather say that plainly than show you the wrong product.
                  </p>
                </>
              )}
              {!matchLoading && matchDone && (
                <div style={{ marginTop: 22 }}>
                  <p style={{ fontWeight: 800, fontSize: 18, margin: "0 0 6px" }}>Change this item</p>
                  <p style={{ color: "#7a6353", fontWeight: 600, margin: "0 0 12px" }}>
                    See the {piece.toLowerCase()} in another style.
                  </p>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
                    {STYLES.map((s) => (
                      <button
                        key={s}
                        type="button"
                        style={chipStyle(matchStyle === s)}
                        onClick={() => { setMatchStyle(s); loadMatches(piece, undefined, undefined, s); }}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </section>
          )}

          <section className="panel" id="shop" style={{ marginTop: 26 }}>
            <h2 style={{ marginTop: 0 }}>Shop {shoppingPieces.length} pieces, numbers 1 to {shoppingPieces.length}</h2>
            <p style={{ color: "#7a6353", fontWeight: 600 }}>
              Tap a number on the picture, or tap the same number in this list. Both open the same planned product first. Exact pieces and closest real matches are labelled honestly.
              {locatedCount < shoppingPieces.length
                ? ` ${locatedCount} of ${shoppingPieces.length} numbers could be marked on the picture with confidence. The rest keep their number here. Tap the number to shop that piece. We never put a number on the wrong item.`
                : " Every number below matches the same number on the picture."}
              {" "}The store page shows the final price. Your budget for the whole room is ${budget.toLocaleString()} {country === "CA" ? "CAD" : "USD"}.
            </p>

            <ol className="shopping-number-list">
              {shoppingPieces.map((pc) => {
                const h = hotspots.find((spot) => spot.piece === pc);
                const n = numberForPiece(pc);
                return (
                  <li key={pc}>
                    <button
                      type="button"
                      className={pc === piece ? "shopping-number-item active" : "shopping-number-item"}
                      aria-label={`Shop number ${n}, the ${pc.toLowerCase()}${h ? ", marked on the picture" : ", tap to shop"}`}
                      onClick={() => { setPiece(pc); setMatchStyle(resultStyle ?? style); openBuyPanel(); loadMatches(pc, h); }}
                    >
                      <span className="shopping-number">{n}</span>
                      <span className="shopping-piece">
                        <strong>{pc}</strong>
                        <small>{planPicks[pc]?.claim === "exact" ? "Exact product. " : "Closest real match, not exact. "}{h ? "Marked on the picture. Tap to shop." : "Not marked on the picture. Tap to shop."}</small>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ol>

            <p style={{ fontWeight: 800, fontSize: 18, margin: "22px 0 10px" }}>Or look for a used one and save:</p>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
              {usedLinks(piece).map((s) => (
                <a key={s.name} href={s.url} target="_blank" rel="noopener noreferrer" style={usedBtn}>
                  {s.name} →
                </a>
              ))}
            </div>

            <p style={{ color: "#7a6353", fontWeight: 600, marginTop: 20 }}>
              Exact products are labelled The one in your design. Closest real matches are labelled Closest real match and are never presented as exact. Similar alternatives are labelled clearly and follow.
            </p>
          </section>
        </>
      )}
    </main>
  );
}
