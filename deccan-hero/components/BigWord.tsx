"use client";

import { useLayoutEffect, useRef, useState } from "react";

const WORD = "TRANSPORT";
/** Tight tracking, in em. */
const TRACKING = -0.025;
/** How far glyphs may be stretched vertically beyond their drawn proportions.
 *  ~1.25 turns League Gothic into Humane-like 3:1 letters on desktop; the cap
 *  stops narrow portrait screens from turning the word into barcodes. */
const MAX_STRETCH = 1.6;

type Box = { vb: string; x: number; y: number; height: number | null };

/**
 * The background word, drawn as SVG text measured from the real font's ink
 * bounds so its letters touch the box exactly: full width between the gutters,
 * as tall as the box allows (up to MAX_STRETCH).
 */
export default function BigWord({ className = "" }: { className?: string }) {
  const boxRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<SVGTextElement>(null);
  // Sensible League Gothic numbers so the first paint is already close.
  const [box, setBox] = useState<Box>({ vb: "0 0 333 76", x: 1, y: 76, height: null });

  useLayoutEffect(() => {
    const el = boxRef.current;
    const text = textRef.current;
    if (!el || !text) return;
    const ctx = document.createElement("canvas").getContext("2d");
    if (!ctx) return;

    let natural = { w: 333, h: 76, left: 1, ascent: 76 };
    let cancelled = false;

    const measure = () => {
      const family = getComputedStyle(text).fontFamily;
      ctx.font = `400 100px ${family}`;
      const spacing = TRACKING * 100;
      const supportsSpacing = "letterSpacing" in ctx;
      if (supportsSpacing) (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = `${spacing}px`;
      const m = ctx.measureText(WORD);
      const w = m.actualBoundingBoxLeft + m.actualBoundingBoxRight + (supportsSpacing ? 0 : spacing * (WORD.length - 1));
      const h = m.actualBoundingBoxAscent + Math.max(0, m.actualBoundingBoxDescent);
      natural = { w, h, left: m.actualBoundingBoxLeft, ascent: m.actualBoundingBoxAscent };
    };

    const fit = () => {
      const { width, height } = el.getBoundingClientRect();
      if (!width || !height) return;
      const drawnHeight = (width / natural.w) * natural.h;
      const h = Math.min(height, drawnHeight * MAX_STRETCH);
      setBox({
        vb: `0 0 ${natural.w.toFixed(2)} ${natural.h.toFixed(2)}`,
        x: natural.left,
        y: natural.ascent,
        height: h,
      });
    };

    const family = getComputedStyle(text).fontFamily;
    document.fonts.load(`400 100px ${family}`, WORD).finally(() => {
      if (cancelled) return;
      measure();
      fit();
    });

    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => {
      cancelled = true;
      ro.disconnect();
    };
  }, []);

  return (
    <div ref={boxRef} className={className} aria-hidden="true">
      <svg
        viewBox={box.vb}
        preserveAspectRatio="none"
        width="100%"
        height={box.height ?? "100%"}
        style={{ display: "block", overflow: "visible" }}
        focusable="false"
      >
        <text
          ref={textRef}
          x={box.x}
          y={box.y}
          className="font-display"
          fontSize={100}
          fill="var(--word)"
          fillOpacity={0.88}
          style={{ letterSpacing: `${TRACKING}em` }}
        >
          {WORD}
        </text>
      </svg>
    </div>
  );
}
