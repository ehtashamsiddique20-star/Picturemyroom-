"use client";
import { useEffect, useState } from "react";
import {
  MAX_SAVED_PROJECTS,
  downloadFileName,
  loadSavedProjects,
  moneyText,
  shoppingListCsv,
  shoppingListText,
  storeSavedProjects,
  type SavedHotspot,
  type SavedItem,
  type SavedProject,
} from "./saved-projects";

// Save, reopen and download designs.
//
// Saved projects live in this browser on this device, tied to the signed
// in account. They do not sync to other devices yet, and the words on
// screen say so. Downloads give the design picture itself plus the
// shopping list with the real store links and prices from the catalogue.
//
// Saving and downloads are open to every signed in account for now. Gold
// and Premium promise them, and paid plan activation is still being
// finished, so gating them to a paid plan today would lock out people
// who already paid. Tighten this to Gold and Premium once plan
// activation is automatic.

export type CurrentDesign = {
  photo: string;
  result: string;
  style: string;
  roomType: string;
  budget: number;
  country: "CA" | "US";
  pieces: { n: number; piece: string; productId: string; name: string; look?: string; colour?: string; claim?: "exact" | "closest" }[];
  hotspots: SavedHotspot[];
};

type Props = {
  account: { id: string; email: string } | null;
  current: CurrentDesign | null;
  onOpen: (project: SavedProject) => void;
};

const primaryBtn: React.CSSProperties = {
  display: "inline-block",
  padding: "12px 20px",
  borderRadius: 12,
  background: "#3b2314",
  color: "#ffffff",
  fontWeight: 700,
  border: "none",
  cursor: "pointer",
  fontSize: 16,
};

const quietBtn: React.CSSProperties = {
  display: "inline-block",
  padding: "12px 20px",
  borderRadius: 12,
  background: "#ffffff",
  color: "#3b2314",
  border: "2px solid #3b2314",
  fontWeight: 700,
  cursor: "pointer",
  fontSize: 16,
  textDecoration: "none",
};

// Load the exact planned product for each numbered piece from the real
// catalogue. The first match is the product the design was built around.
// If its details cannot be loaded, the piece keeps its real product name
// and no price or link is guessed.
async function loadExactItems(current: CurrentDesign): Promise<SavedItem[]> {
  return Promise.all(
    current.pieces.map(async (piece) => {
      const base: SavedItem = {
        n: piece.n,
        piece: piece.piece,
        productId: piece.productId,
        name: piece.name,
        look: piece.look,
        colour: piece.colour,
        claim: piece.claim ?? "closest",
      };
      try {
        const res = await fetch("/api/match", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            piece: piece.piece,
            style: current.style,
            country: current.country,
            pickId: piece.productId,
            claim: piece.claim ?? "closest",
          }),
        });
        const data = await res.json().catch(() => null);
        const products = Array.isArray(data?.products) ? data.products : [];
        const exact = products.find((p: any) => p && p.id === piece.productId);
        if (!exact) return base;
        return {
          ...base,
          name: typeof exact.name === "string" && exact.name ? exact.name : base.name,
          retailer: typeof exact.retailer === "string" ? exact.retailer : undefined,
          price: typeof exact.price === "number" ? exact.price : undefined,
          currency: typeof exact.currency === "string" ? exact.currency : undefined,
          url: typeof exact.url === "string" ? exact.url : undefined,
        };
      } catch {
        return base;
      }
    })
  );
}

// Keep a copy of the design picture on this device so a saved project
// still opens later. The picture is shrunk to keep device storage small.
// If the browser cannot copy it, the original picture address is kept.
function copyPicture(imageUrl: string): Promise<string> {
  return new Promise((resolve) => {
    if (imageUrl.startsWith("data:")) return resolve(imageUrl);
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      try {
        const max = 1024;
        const scale = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
        canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
        const ctx = canvas.getContext("2d");
        if (!ctx) return resolve(imageUrl);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", 0.8));
      } catch {
        resolve(imageUrl);
      }
    };
    img.onerror = () => resolve(imageUrl);
    img.src = imageUrl;
  });
}

function saveBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export default function SavedProjects({ account, current, onOpen }: Props) {
  const [projects, setProjects] = useState<SavedProject[]>([]);
  const [busy, setBusy] = useState("");
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    setProjects(account ? loadSavedProjects(account.id) : []);
  }, [account?.id]);

  if (!account && !current) return null;

  const title = current ? `${current.style} ${current.roomType.toLowerCase()}` : "";

  async function downloadPicture(image: string, name: string) {
    setBusy("picture");
    setMessage(null);
    try {
      const res = await fetch(image);
      if (!res.ok) throw new Error("fetch failed");
      const blob = await res.blob();
      const ext = blob.type.includes("png") ? "png" : "jpg";
      saveBlob(blob, `${downloadFileName(name, "design")}.${ext}`);
      setMessage("Your design picture is downloading.");
    } catch {
      // Some picture hosts block direct downloads. Opening the picture
      // lets the visitor save it from there instead of failing silently.
      window.open(image, "_blank", "noopener,noreferrer");
      setMessage("Your design picture opened in a new tab. Save it from there to keep it.");
    } finally {
      setBusy("");
    }
  }

  async function downloadList(kind: "csv" | "txt", project?: SavedProject) {
    setBusy(kind);
    setMessage(null);
    try {
      const meta = project
        ? {
            title: project.title,
            style: project.style,
            roomType: project.roomType,
            budget: project.budget,
            country: project.country,
          }
        : {
            title,
            style: current!.style,
            roomType: current!.roomType,
            budget: current!.budget,
            country: current!.country,
          };
      const items = project ? project.items : await loadExactItems(current!);
      if (!items.length) {
        setMessage("There are no shoppable pieces in this design yet, so there is no list to download.");
        return;
      }
      const text = kind === "csv" ? shoppingListCsv(meta, items) : shoppingListText(meta, items);
      saveBlob(
        new Blob([text], { type: kind === "csv" ? "text/csv" : "text/plain" }),
        `${downloadFileName(meta.title, "shopping-list")}.${kind}`
      );
      setMessage("Your shopping list is downloading. It has the real store links and prices.");
    } finally {
      setBusy("");
    }
  }

  async function saveCurrent() {
    if (!account || !current) return;
    setBusy("save");
    setMessage(null);
    try {
      const [items, resultCopy] = await Promise.all([
        loadExactItems(current),
        copyPicture(current.result),
      ]);
      const project: SavedProject = {
        id: crypto.randomUUID(),
        createdAt: new Date().toISOString(),
        title,
        style: current.style,
        roomType: current.roomType,
        budget: current.budget,
        country: current.country,
        photo: current.photo,
        result: resultCopy,
        items,
        hotspots: current.hotspots,
      };
      const next = storeSavedProjects(account.id, [project, ...projects]);
      setProjects(next);
      setMessage(
        next.length >= MAX_SAVED_PROJECTS
          ? `Saved on this device. You now have ${MAX_SAVED_PROJECTS} saved projects here, which is the most this device keeps. Saving another one removes the oldest.`
          : "Saved on this device. Find it under your saved projects below, on this device."
      );
    } catch {
      setMessage(
        "This device has no room left for another saved project. Delete an older saved project below, then save again."
      );
    } finally {
      setBusy("");
    }
  }

  function removeProject(project: SavedProject) {
    if (!account) return;
    try {
      setProjects(storeSavedProjects(account.id, projects.filter((p) => p.id !== project.id)));
      setMessage(`Deleted "${project.title}" from this device.`);
    } catch {
      setMessage("That project could not be deleted. Please try again.");
    }
  }

  return (
    <section className="panel" style={{ marginTop: 26 }} aria-label="Save and download">
      <h2 style={{ marginTop: 0 }}>Save and download</h2>
      {!account ? (
        <p style={{ color: "#7a6353", fontWeight: 600 }}>
          <a href="/login">Sign in or create a free account</a> to save this design and
          download the picture and shopping list. Saved projects stay on this device.
          They do not sync to other devices yet.
        </p>
      ) : (
        <>
          <p style={{ color: "#7a6353", fontWeight: 600 }}>
            Saving and downloads are included with Gold and Premium, and they are open to
            every signed in account right now. Saved projects stay in this browser on this
            device, tied to your account. They do not sync to other devices yet, and
            clearing your browser data removes them.
          </p>
          {current ? (
            <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
              <button type="button" style={primaryBtn} disabled={Boolean(busy)} onClick={saveCurrent}>
                {busy === "save" ? "Saving…" : "Save this design on this device"}
              </button>
              <button
                type="button"
                style={quietBtn}
                disabled={Boolean(busy)}
                onClick={() => downloadPicture(current.result, title)}
              >
                {busy === "picture" ? "Downloading…" : "Download design picture"}
              </button>
              <button
                type="button"
                style={quietBtn}
                disabled={Boolean(busy)}
                onClick={() => downloadList("csv")}
              >
                {busy === "csv" ? "Making list…" : "Download shopping list (CSV)"}
              </button>
              <button
                type="button"
                style={quietBtn}
                disabled={Boolean(busy)}
                onClick={() => downloadList("txt")}
              >
                {busy === "txt" ? "Making list…" : "Download shopping list (text)"}
              </button>
            </div>
          ) : (
            <p style={{ color: "#7a6353", fontWeight: 600 }}>
              Create a design above, then save it here and download the picture and
              shopping list.
            </p>
          )}
          {message && (
            <p role="status" style={{ fontWeight: 700, marginTop: 14 }}>
              {message}
            </p>
          )}
          <h3 style={{ margin: "26px 0 6px" }}>Your saved projects on this device</h3>
          {projects.length === 0 ? (
            <p style={{ color: "#7a6353", fontWeight: 600, marginTop: 0 }}>
              Nothing saved on this device yet.
            </p>
          ) : (
            <div style={{ display: "grid", gap: 14 }}>
              {projects.map((project) => {
                const savedOn = project.createdAt
                  ? new Date(project.createdAt).toLocaleDateString(undefined, {
                      year: "numeric",
                      month: "short",
                      day: "numeric",
                    })
                  : "";
                return (
                  <article
                    key={project.id}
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
                      src={project.result}
                      alt={`Saved ${project.title} design`}
                      style={{ width: 96, height: 96, objectFit: "cover", borderRadius: 10, flexShrink: 0 }}
                    />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <p style={{ margin: "0 0 4px", fontWeight: 800 }}>{project.title}</p>
                      <p style={{ margin: "0 0 10px", color: "#7a6353", fontWeight: 600 }}>
                        {savedOn ? `Saved ${savedOn}. ` : ""}
                        {project.items.length} shoppable {project.items.length === 1 ? "piece" : "pieces"}.
                        Room budget {moneyText(project.budget, project.country === "CA" ? "CAD" : "USD")}.
                      </p>
                      <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
                        <button type="button" style={primaryBtn} onClick={() => onOpen(project)}>
                          Open this design
                        </button>
                        <button
                          type="button"
                          style={quietBtn}
                          disabled={Boolean(busy)}
                          onClick={() => downloadPicture(project.result, project.title)}
                        >
                          Download picture
                        </button>
                        <button
                          type="button"
                          style={quietBtn}
                          disabled={Boolean(busy)}
                          onClick={() => downloadList("csv", project)}
                        >
                          Shopping list (CSV)
                        </button>
                        <button
                          type="button"
                          style={quietBtn}
                          onClick={() => removeProject(project)}
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}
    </section>
  );
}
