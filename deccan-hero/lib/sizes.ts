/**
 * `sizes` for a layer drawn at `vw` viewport widths, with the device pixel
 * ratio capped at ~1.5: a 2x or 3x screen is told the slot is smaller, so it
 * picks a 1.5x file. The scene is soft photography behind grain; 1.5x is
 * visually the same and decodes/uploads ~45% fewer pixels.
 */
export function cappedSizes(vw: number) {
  const r = (f: number) => `${Math.max(1, Math.round(vw * f))}vw`;
  return `(min-resolution: 2.5dppx) ${r(0.5)}, (min-resolution: 1.9dppx) ${r(0.75)}, (min-resolution: 1.6dppx) ${r(0.9)}, ${vw}vw`;
}
