"use client";
import { useState } from "react";

// Draggable before and after comparison. The range input covers the
// whole image so the slider works with touch, mouse and keyboard.
export default function BeforeAfter({ src, alt }: { src: string; alt: string }) {
  const [pos, setPos] = useState(50);
  return (
    <>
      <img className="ba-img" src={src} alt={alt} />
      <div
        className="ba-before"
        style={{ backgroundImage: `url(${src})`, clipPath: `inset(0 ${100 - pos}% 0 0)` }}
      />
      <div className="ba-line" style={{ left: `${pos}%` }} />
      <span className="ba-handle" style={{ left: `${pos}%` }} aria-hidden="true">‹›</span>
      <span className="ba-tag ba-tag-l">Before</span>
      <span className="ba-tag ba-tag-r">After</span>
      <input
        className="ba-range"
        type="range"
        min={4}
        max={96}
        value={pos}
        onChange={(e) => setPos(Number(e.target.value))}
        aria-label="Slide to compare before and after"
      />
    </>
  );
}
