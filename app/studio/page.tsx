"use client";
import { useRef, useState } from "react";

const STYLES = [
  "Modern Minimalist", "Scandinavian", "Contemporary", "Luxury", "Industrial",
  "Traditional", "South Asian", "Warm Minimalist", "Budget-friendly",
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
  x: number;
  y: number;
  bx?: number;
  by?: number;
  bw?: number;
  bh?: number;
};

type MatchProduct = {
  id: string;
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

type PlanPick = {
  piece: string;
  productId: string;
  name: string;
  look: string;
};

const ROOM_TYPES = [
  "Living room", "Bedroom", "Kitchen", "Dining room",
  "Home office", "Kids' room", "Other room",
];

type Country = "CA" | "US";

function storeLinks(piece: string, style: string, country: Country) {
  const q = encodeURIComponent(`${style} ${piece}`.toLowerCase());
  const item = encodeURIComponent(piece.toLowerCase());
  if (country === "US") {
    return [
      { name: "Wayfair", url: `https://www.wayfair.com/keyword.php?keyword=${q}` },
      { name: "Amazon", url: `https://www.amazon.com/s?k=${q}` },
      { name: "Walmart", url: `https://www.walmart.com/search?q=${q}` },
      { name: "IKEA", url: `https://www.ikea.com/us/en/search/?q=${item}` },
    ];
  }
  return [
    { name: "Wayfair", url: `https://www.wayfair.ca/keyword.php?keyword=${q}` },
    { name: "Amazon", url: `https://www.amazon.ca/s?k=${q}` },
    { name: "Walmart", url: `https://www.walmart.ca/search?q=${q}` },
    { name: "IKEA", url: `https://www.ikea.com/ca/en/search/?q=${item}` },
  ];
}

function usedLinks(piece: string) {
  const item = encodeURIComponent(piece.toLowerCase());
  return [
    { name: "Facebook Marketplace", url: `https://www.facebook.com/marketplace/search/?query=${item}` },
  ];
}

// Shrink the photo before it is sent: full-size phone photos are several MB,
// and the server rejects requests over ~4.5 MB. A 1280px JPEG is plenty for a
// redesign and keeps the request small and fast.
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
          if (scale === 1 && file.size < 1500000) return resolve(rawUrl);
          const canvas = document.createElement("canvas");
          canvas.width = Math.round(img.width * scale);
          canvas.height = Math.round(img.height * scale);
          const ctx = canvas.getContext("2d");
          if (!ctx) return resolve(rawUrl);
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          resolve(canvas.toDataURL("image/jpeg", 0.82));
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
  const timer = useRef<any>(null);

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    const url = await shrinkPhoto(f);
    if (url) { setPhoto(url); setResult(null); setError(null); setHotspots([]); setBuyOpen(false); setMatches([]); setMatchDone(false); setPlanPicks({}); setForcedPicks({}); }
  }

  // Load real products that look like the pictured piece. When the tap came
  // from a number on the picture, the item's average colour is read from the
  // picture first and sent along so the closest colours rank first. The
  // product the design was built around for the piece is sent as pickId so
  // it comes first, labelled "The one in your design". A style chosen in
  // the Change this item area overrides the design style; in that case no
  // pick is forced, because the pick belongs to the design's own style.
  async function loadMatches(forPiece: string, hotspot?: Hotspot, pickId?: string, styleOverride?: string) {
    setMatchLoading(true);
    setMatches([]);
    setMatchDone(false);
    let colour: string | null = null;
    if (hotspot && result) colour = await averageColour(result, hotspot);
    const effectiveStyle = styleOverride ?? style;
    const usePick =
      effectiveStyle === style
        ? pickId ?? forcedPicks[forPiece]?.id ?? planPicks[forPiece]?.productId
        : undefined;
    try {
      const res = await fetch("/api/match", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ piece: forPiece, style: effectiveStyle, country, colour, pickId: usePick }),
      });
      const data = await res.json();
      setMatches(Array.isArray(data?.products) ? data.products : []);
    } catch {
      setMatches([]);
    } finally {
      setMatchLoading(false);
      setMatchDone(true);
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
  async function runDesign(forced?: { piece: string; product: MatchProduct }) {
    if (!photo) return;
    setBusy(true); setError(null); setResult(null); setSecs(0); setHotspots([]); setBuyOpen(false); setMatches([]); setMatchDone(false);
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
        `Transform this ${roomType.toLowerCase()} into a ${style} ${roomType.toLowerCase()}. First remove ALL existing furniture, ` +
        `wall art, decor and clutter. Keep only the architecture unchanged: same walls, ` +
        `windows, doors, floor, ceiling and camera angle. Then furnish the empty room ` +
        `with brand-new ${style} furniture and decor, styled completely in the ${style} ` +
        `look, with a total furnishing cost around $${budget} ${currency}. ` +
        dims +
        (notes.trim() ? `About this room and what the owner wants: ${notes.trim()}. ` : "") +
        (keep.trim() ? `Keep these existing items exactly as they are, unchanged: ${keep.trim()}. ` : "") +
        (remove.trim() ? `Remove these items completely, they must not appear: ${remove.trim()}. ` : "") +
        (colours.trim() ? `Colour preferences: ${colours.trim()}. ` : "") +
        (smallRoom ? `This is a small room / rental: choose space-saving, multi-use pieces, and make no permanent changes. ` : "") +
        `Finish every part of the room like a complete interior-design project: decorate ` +
        `empty walls with artwork, a mirror or shelves in the style, with no wall left bare ` +
        `and plain, and add lighting, cushions, textiles and a plant so the room looks ` +
        `finished and lived-in. Bright natural light, photorealistic interior-design ` +
        `magazine photo.`;
      let picks: PlanPick[] = [];
      try {
        const planRes = await fetch("/api/plan", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ style, country, budget }),
        });
        const planData = await planRes.json();
        if (Array.isArray(planData?.picks)) picks = planData.picks;
      } catch {
        picks = [];
      }
      const mergedForced: Record<string, MatchProduct> = {
        ...forcedPicks,
        ...(forced ? { [forced.piece]: forced.product } : {}),
      };
      if (forced) setForcedPicks(mergedForced);
      const byPiece = new Map<string, PlanPick>();
      for (const p of picks) byPiece.set(p.piece, p);
      for (const [pc, prod] of Object.entries(mergedForced)) {
        byPiece.set(pc, { piece: pc, productId: prod.id, name: prod.name, look: prod.look });
      }
      picks = Array.from(byPiece.values());
      const pickMap: Record<string, PlanPick> = {};
      for (const p of picks) pickMap[p.piece] = p;
      setPlanPicks(pickMap);

      const res = await fetch("/api/render", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt, imageUrl: photo, picks }),
      });
      // Read as text first: some failures (e.g. photo too large) come back as
      // plain text, and parsing them as JSON is what produced the old
      // "Unexpected token ... is not valid JSON" message.
      const text = await res.text();
      let data: any = null;
      try { data = JSON.parse(text); } catch { /* not JSON, handled below */ }
      if (!res.ok) {
        if (res.status === 413)
          throw new Error("That photo is too large. Please try a different photo.");
        throw new Error((data && data.error) || "The design could not be made. Please try again.");
      }
      if (!data || !data.image)
        throw new Error("The design could not be made. Please try again.");
      setResult(data.image);
      const hs: Hotspot[] = Array.isArray(data.hotspots) ? data.hotspots : [];
      setHotspots(hs);
      if (hs.length) setPiece(hs[0].piece);
      if (forced) {
        // Show the forced product first for its piece in the buy panel.
        setPiece(forced.piece);
        setMatchStyle(style);
        openBuyPanel();
        loadMatches(forced.piece, undefined, forced.product.id);
      }
    } catch (e: any) {
      setError(e.message || "Something went wrong. Please try again.");
    } finally {
      clearInterval(timer.current);
      setBusy(false);
    }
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

  return (
    <main className="wrap">
      <section className="studio-hero">
        <h1>Design Studio</h1>
        <p>Upload a room photo, choose your style, and create a polished redesign that keeps your room’s layout.</p>
      </section>
      <div className="panel">
      <label className="lbl" style={{ marginTop: 0 }}>Your country</label>
      <div style={{ display: "flex", gap: 10, marginBottom: 18 }}>
        <button type="button" style={chipStyle(country === "CA")} onClick={() => setCountry("CA")}>Canada (CAD)</button>
        <button type="button" style={chipStyle(country === "US")} onClick={() => setCountry("US")}>United States (USD)</button>
      </div>
      <div className="drop">
        {photo ? <img src={photo} alt="Your room" /> : <p style={{ color: "#7a6353", fontWeight: 700 }}>Add a photo of your room to start.</p>}
        <div className="upload-actions">
          <label className="cta" style={{ cursor: "pointer" }}>
            Take a photo
            <input type="file" accept="image/*" capture="environment" hidden onChange={onFile} />
          </label>
          <label className="cta btn-dark" style={{ cursor: "pointer" }}>
            Upload a photo
            <input type="file" accept="image/*" hidden onChange={onFile} />
          </label>
        </div>
      </div>

      <label className="lbl">Style</label>
      <select value={style} onChange={(e) => setStyle(e.target.value)}>
        {STYLES.map((s) => <option key={s}>{s}</option>)}
      </select>

      <label className="lbl">Room type</label>
      <select value={roomType} onChange={(e) => setRoomType(e.target.value)}>
        {ROOM_TYPES.map((s) => <option key={s}>{s}</option>)}
      </select>

      <label className="lbl">Room budget (total, {country === "CA" ? "CAD" : "USD"})</label>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 10, marginBottom: 10 }}>
        {[500, 1000, 2000, 5000].map((amt) => (
          <button key={amt} type="button" style={chipStyle(budget === amt)} onClick={() => setBudget(amt)}>
            ${amt.toLocaleString()}
          </button>
        ))}
      </div>
      <input type="number" min={100} step={50} value={budget} onChange={(e) => setBudget(Number(e.target.value))} aria-label="Custom budget amount" />

      <label className="lbl">Anything you want to KEEP, exactly as it is?</label>
      <input type="text" value={keep} onChange={(e) => setKeep(e.target.value)} placeholder="Example: my sofa, the wooden bookcase" />

      <label className="lbl">Anything you want REMOVED?</label>
      <input type="text" value={remove} onChange={(e) => setRemove(e.target.value)} placeholder="Example: the old TV, the clutter on the table" />

      <label className="lbl">Describe your room or what you want (optional)</label>
      <input type="text" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Example: need a reading corner and storage for kids' toys" />

      <label className="lbl">Colours you love or want to avoid (optional)</label>
      <input type="text" value={colours} onChange={(e) => setColours(e.target.value)} placeholder="Example: love sage and cream, avoid grey" />

      <label className="lbl">Room size in feet (optional)</label>
      <div style={{ display: "flex", gap: 10 }}>
        <input type="number" min={0} value={dimL} onChange={(e) => setDimL(e.target.value)} placeholder="Length" aria-label="Room length in feet" />
        <input type="number" min={0} value={dimW} onChange={(e) => setDimW(e.target.value)} placeholder="Width" aria-label="Room width in feet" />
        <input type="number" min={0} value={dimH} onChange={(e) => setDimH(e.target.value)} placeholder="Height" aria-label="Room height in feet" />
      </div>

      <label style={{ display: "flex", gap: 10, alignItems: "flex-start", marginTop: 16, fontWeight: 600, cursor: "pointer" }}>
        <input type="checkbox" checked={smallRoom} onChange={(e) => setSmallRoom(e.target.checked)} style={{ marginTop: 4, width: 18, height: 18 }} />
        <span>Small room or rental friendly: space-saving pieces, no permanent changes</span>
      </label>

      <div style={{ marginTop: 22 }}>
        <button className="cta" disabled={!photo || busy} onClick={generate}>
          {busy ? "Designing…" : "Quick design for free"}
        </button>
        {busy && <span className="timer"> {secs}s. Good designs take a few seconds.</span>}
      </div>

      {error && <div className="err">{error}</div>}

      </div>
      {result && (
        <>
          <div className="row" style={{ marginTop: 26 }}>
            <figure><img src={photo!} alt="Before" style={{ width: "100%", borderRadius: 10 }} /><figcaption>Before</figcaption></figure>
            <figure>
              <div style={{ position: "relative" }}>
                <img src={result} alt="Your redesign" style={{ width: "100%", borderRadius: 10, display: "block" }} />
                {hotspots.map((h) => (
                  <button
                    key={h.n}
                    aria-label={`Shop the ${h.piece}`}
                    onClick={() => {
                      setPiece(h.piece);
                      setMatchStyle(style);
                      openBuyPanel();
                      loadMatches(h.piece, h);
                    }}
                    style={{
                      position: "absolute",
                      left: `${h.x}%`,
                      top: `${h.y}%`,
                      transform: "translate(-50%, -50%)",
                      width: 34,
                      height: 34,
                      borderRadius: "50%",
                      border: "2px solid #ffffff",
                      background: "linear-gradient(150deg, #c8742a, #96500f)",
                      color: "#ffffff",
                      fontWeight: 800,
                      fontSize: 16,
                      cursor: "pointer",
                      boxShadow: "0 4px 14px rgba(11,16,32,.35)",
                      zIndex: 2,
                    }}
                  >
                    {h.n}
                  </button>
                ))}
              </div>
              <figcaption>After: {style}{hotspots.length ? " · Tap a number on the picture to shop that item" : ""}</figcaption>
            </figure>
          </div>

          {buyOpen && (
            <section className="panel" id="buypanel" style={{ marginTop: 26 }}>
              <h2 style={{ marginTop: 0 }}>Buy the {piece.toLowerCase()}</h2>
              {matchLoading && (
                <p style={{ color: "#7a6353", fontWeight: 600 }}>
                  Finding the closest real products you can buy.
                </p>
              )}
              {!matchLoading && matches.length > 0 && (
                <div style={{ display: "grid", gap: 14 }}>
                  {matches.map((m) => (
                    <article
                      key={m.url}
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
                        alt={m.name}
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
                            onClick={() => runDesign({ piece, product: m })}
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
                    No matched products for this piece yet.
                  </p>
                  <p style={{ fontWeight: 800, fontSize: 18, margin: "18px 0 10px" }}>
                    Search the stores yourself:
                  </p>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
                    {storeLinks(piece, style, country).map((s) => (
                      <a key={s.name} href={s.url} target="_blank" rel="noopener noreferrer" style={storeBtn}>
                        {s.name} →
                      </a>
                    ))}
                  </div>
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
            <h2 style={{ marginTop: 0 }}>Shop this look</h2>
            <p style={{ color: "#7a6353", fontWeight: 600 }}>
              {hotspots.length
                ? "Every new item in your design has a number on the picture. Tap a number, or tap it in the list, then pick a store to buy that item."
                : "Like a piece in your new room? Tap it below, then pick a store."}
              {" "}The store page shows the real price. Buy it there if you like it.
              Your budget for the whole room is ${budget.toLocaleString()} {country === "CA" ? "CAD" : "USD"}.
            </p>

            <div style={{ display: "flex", flexWrap: "wrap", gap: 10, margin: "16px 0 20px" }}>
              {hotspots.length
                ? hotspots.map((h) => (
                    <button key={h.n} style={chipStyle(h.piece === piece)} onClick={() => { setPiece(h.piece); setMatchStyle(style); openBuyPanel(); loadMatches(h.piece, h); }}>
                      {h.n} · {h.piece}
                    </button>
                  ))
                : PIECES.map((p) => (
                    <button key={p} style={chipStyle(p === piece)} onClick={() => { setPiece(p); setMatchStyle(style); openBuyPanel(); loadMatches(p); }}>
                      {p}
                    </button>
                  ))}
            </div>

            <p style={{ fontWeight: 800, fontSize: 18, margin: "0 0 10px" }}>Buy the {piece.toLowerCase()} new:</p>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
              {storeLinks(piece, style, country).map((s) => (
                <a key={s.name} href={s.url} target="_blank" rel="noopener noreferrer" style={storeBtn}>
                  {s.name} →
                </a>
              ))}
            </div>

            <p style={{ fontWeight: 800, fontSize: 18, margin: "22px 0 10px" }}>Or buy it used and save:</p>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
              {usedLinks(piece).map((s) => (
                <a key={s.name} href={s.url} target="_blank" rel="noopener noreferrer" style={usedBtn}>
                  {s.name} →
                </a>
              ))}
            </div>

            <p style={{ color: "#7a6353", fontWeight: 600, marginTop: 20 }}>
              Tip: open two or three stores and compare the same piece, because prices
              for the same item can differ a lot.
            </p>
          </section>
        </>
      )}
    </main>
  );
}
