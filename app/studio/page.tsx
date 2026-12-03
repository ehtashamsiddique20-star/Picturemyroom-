"use client";
import { useRef, useState } from "react";

const STYLES = [
  "Modern Minimalist", "Scandinavian", "Contemporary", "Luxury", "Industrial",
  "Traditional", "South Asian", "Warm Minimalist", "Budget-friendly",
];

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

export default function Studio() {
  const [photo, setPhoto] = useState<string | null>(null);
  const [style, setStyle] = useState(STYLES[0]);
  const [budget, setBudget] = useState<number>(1000);
  const [result, setResult] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [secs, setSecs] = useState(0);
  const timer = useRef<any>(null);

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    const url = await shrinkPhoto(f);
    if (url) { setPhoto(url); setResult(null); setError(null); }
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

  function download() {
    if (!result) return;
    const a = document.createElement("a");
    a.href = result;
    a.download = "picturemyroom-design.jpg";
    a.click();
  }

  return (
    <main className="wrap">
      <section className="studio-hero">
        <h1>Design Studio</h1>
        <p>Upload a room photo, choose your style, and create a polished redesign that keeps your room’s layout.</p>
      </section>
      <div className="panel">
        <p className="step-label"><span>1</span>Add your room photo</p>
        <div className="drop">
          {photo ? <img className="result-img" src={photo} alt="Your room" /> : <><p className="drop-empty">Add a photo of your room to start.</p><p className="drop-hint">Use a clear, well-lit photo for the best redesign.</p></>}
          <div className="upload-actions">
            <label className="cta">
              Take a photo
              <input type="file" accept="image/*" capture="environment" hidden onChange={onFile} />
            </label>
            <label className="cta btn-dark">
              Upload a photo
              <input type="file" accept="image/*" hidden onChange={onFile} />
            </label>
          </div>
        </div>

        <p className="step-label"><span>2</span>Pick a style &amp; budget</p>
        <label className="lbl">Style</label>
        <select value={style} onChange={(e) => setStyle(e.target.value)}>
          {STYLES.map((s) => <option key={s}>{s}</option>)}
        </select>

        <label className="lbl">Room budget (total)</label>
        <input type="number" min={100} step={50} value={budget} onChange={(e) => setBudget(Number(e.target.value))} />

        <div className="studio-actions">
          <button className="cta" disabled={!photo || busy} onClick={generate}>
            {busy ? "Designing…" : "Quick design — free"}
          </button>
          {busy && <span className="timer">{secs}s — good designs take a few seconds.</span>}
        </div>

        {error && <div className="err">{error}</div>}

        {result && (
          <div className="result-block">
            <p className="step-label"><span>3</span>Your redesign</p>
            <div className="row result-row">
              <figure><img className="result-img" src={photo!} alt="Before" /><figcaption>Before</figcaption></figure>
              <figure><img className="result-img" src={result} alt="Your redesign" /><figcaption>After — {style}</figcaption></figure>
            </div>
            <div className="studio-actions">
              <button className="cta" onClick={download}>Download design</button>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
