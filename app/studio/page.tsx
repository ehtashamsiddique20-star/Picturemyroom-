"use client";
import { useRef, useState } from "react";

const STYLES = [
  "Modern Minimalist", "Scandinavian", "Contemporary", "Luxury", "Industrial",
  "Traditional", "South Asian", "Warm Minimalist", "Budget-friendly",
];

export default function Studio() {
  const [photo, setPhoto] = useState<string | null>(null);
  const [style, setStyle] = useState(STYLES[0]);
  const [budget, setBudget] = useState<number>(1000);
  const [result, setResult] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [secs, setSecs] = useState(0);
  const timer = useRef<any>(null);

  function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    const r = new FileReader();
    r.onload = () => { setPhoto(r.result as string); setResult(null); setError(null); };
    r.readAsDataURL(f);
  }

  async function generate() {
    if (!photo) return;
    setBusy(true); setError(null); setResult(null); setSecs(0);
    const t0 = Date.now();
    timer.current = setInterval(() => setSecs(Math.floor((Date.now() - t0) / 1000)), 500);
    try {
      const prompt =
        `Redesign this exact room in ${style} style. Keep the same walls, windows, doors, ` +
        `camera angle and layout. Replace the furniture and decor with ${style} pieces. ` +
        `Total furnishing budget around $${budget}. Photorealistic interior photo.`;
      const res = await fetch("/api/render", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt, imageUrl: photo }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Render failed");
      setResult(data.image);
    } catch (e: any) {
      setError(e.message || "Something went wrong");
    } finally {
      clearInterval(timer.current);
      setBusy(false);
    }
  }

  return (
    <main className="wrap">
      <section className="studio-hero">
        <h1>Design Studio</h1>
        <p>Upload a room photo, choose your style, and create a polished redesign that keeps your room’s layout.</p>
      </section>
      <div className="panel">
      <div className="drop">
        {photo ? <img src={photo} alt="Your room" /> : <p style={{ color: "#5b6474", fontWeight: 700 }}>Add a photo of your room to start.</p>}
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

      <label className="lbl">Room budget (total)</label>
      <input type="number" min={100} step={50} value={budget} onChange={(e) => setBudget(Number(e.target.value))} />

      <div style={{ marginTop: 22 }}>
        <button className="cta" disabled={!photo || busy} onClick={generate}>
          {busy ? "Designing…" : "Quick design — free"}
        </button>
        {busy && <span className="timer"> {secs}s — good designs take a few seconds.</span>}
      </div>

      {error && <div className="err">{error}</div>}

      </div>
      {result && (
        <div className="row" style={{ marginTop: 26 }}>
          <figure><img src={photo!} alt="Before" style={{ width: "100%", borderRadius: 10 }} /><figcaption>Before</figcaption></figure>
          <figure><img src={result} alt="Your redesign" style={{ width: "100%", borderRadius: 10 }} /><figcaption>After — {style}</figcaption></figure>
        </div>
      )}
    </main>
  );
}
