"use client";

/*
 * The truck driving toward a fixed camera.
 *
 * Flat road, pinhole camera: anything moving straight down its lane toward the
 * camera keeps its image on the rays through the lane's vanishing point V, and
 * its image is scaled about V by k = Z_end / Z. So the whole truck group (body,
 * glow, haze) is one `scale(k)` with transform-origin at V, in plate pixels:
 * its tyres stay on the road and in the same lane at every depth, and k grows
 * like 1/Z, slowly far away and fast as it gets close.
 *
 * V sits just off the left edge of the photo's centred crop on most screens, so
 * the framing (object-position x) is shifted just enough to bring the far end of
 * the road into view, without pushing the arrived truck out of frame. On
 * portrait screens both cannot fit: the framing stays centred and the truck
 * enters from the left edge of the frame (closer, partly in view) instead.
 */

import { MOTION } from "./drive";

const V = MOTION.vanish;
const T = MOTION.plates["04-truck"];
const IW = MOTION.image.w;
const IH = MOTION.image.h;

/** Start scale when the far road is in frame: small, but clearly visible from frame one. */
export const K_FAR = 0.16;
/** Keep clear of the frame edge, with room for the pointer parallax (18px). */
const MARGIN = 28;

export type Framing = {
  /** Plate px -> layer px for the image-space plates. */
  s: number;
  /** object-position x of the full-frame sky, 0..1. */
  p: number;
  /** Shift of the (centred) image space, in px. */
  dx: number;
  dy: number;
  /** Vertical shift of the sky layer so its horizon meets the plates' (portrait only). */
  skyDy: number;
  /** Truck scale at scroll 0. */
  kStart: number;
};

/** Portrait: arrived truck width as a share of the screen width. */
const PORTRAIT_TRUCK_W = 0.88;
/** Portrait: where the arrived truck's tyres touch the road, as a share of the screen height. */
const PORTRAIT_GROUND = 0.62;

export type Box = {
  /** The layer box's offset in the stage (it overhangs: -4% x, -1% y). */
  left: number;
  top: number;
  lw: number;
  lh: number;
  /** Stage size. */
  vw: number;
  vh: number;
};

/**
 * @param far false = reduced motion: no approach, the truck starts arrived
 */
export function frame({ left, top, lw, lh, vw, vh }: Box, far: boolean): Framing {
  const sCover = Math.max(lw / IW, lh / IH);

  if (vw < vh) return portrait({ left, top, lw, lh, vw, vh }, sCover, far);

  const s = sCover;
  const spare = lw - IW * s; // <= 0: the part of the plate cropped away
  const centred: Framing = { s, p: 0.5, dx: 0, dy: 0, skyDy: 0, kStart: 1 };
  if (!far) return centred;
  if (spare > -1) return { ...centred, kStart: K_FAR };

  // Screen x of plate x for a given p: left + spare * p + x * s (spare < 0).
  const farLeft = V.x + (T.x - V.x) * K_FAR; // back of the far truck
  const pFar = (MARGIN - left - farLeft * s) / spare; // p <= pFar shows the far truck
  const pNear = (vw - MARGIN - left - (T.x + T.w) * s) / spare; // p >= pNear keeps the arrived truck in
  // As close to centred as possible: p <= pFar, p >= pNear.
  const p = Math.max(Math.min(0.5, pFar), pNear, 0);
  return { ...centred, p, dx: spare * (p - 0.5), kStart: K_FAR };
}

/**
 * Portrait screens: a full-height "cover" crop would make the truck wider than
 * the phone. Instead the plates are scaled so the arrived truck is ~88% of the
 * screen width, centred, with its tyres at 62% of the height: clear sky (and the
 * word) above, road below, and room for the copy under the bumper. The sky stays
 * full-frame and is slid so its horizon meets the plates'; below the photo a
 * road-coloured floor fades into the page (see .road-floor).
 */
function portrait({ left, top, lw, lh, vw, vh }: Box, sCover: number, far: boolean): Framing {
  const s = Math.min(sCover, (PORTRAIT_TRUCK_W * vw) / T.w);
  const cx = left + lw / 2;
  const cy = top + lh / 2;
  // image space is centred in the layer box: screen = c + d + (plate - size/2) * s
  const dx = vw / 2 - cx - (T.x + T.w / 2 - IW / 2) * s;
  const dy = PORTRAIT_GROUND * vh - cy - (T.y + T.h - IH / 2) * s;
  const horizon = cy + dy + (V.y - IH / 2) * s;
  const skyHorizon = top + (lh - IH * sCover) / 2 + V.y * sCover;

  let kStart = 1;
  if (far) {
    // Start with just the cab entering from the left edge, a fifth of the way in.
    const anchor = T.x + 0.85 * T.w;
    const plateX = (0.2 * vw - cx - dx) / s + IW / 2;
    kStart = Math.min(0.9, Math.max(K_FAR, (plateX - V.x) / (anchor - V.x)));
  }
  return { s, p: 0.5, dx, dy, skyDy: horizon - skyHorizon, kStart };
}

/** Where the constant-speed part ends and the truck eases into its mark. */
const SETTLE = 0.85;

/**
 * Scale for approach progress u (0 = start, 1 = arrived). Physically, constant
 * speed is linear in depth (k = 1/Z), which crawls for most of the way and then
 * jumps. This is the cinematic version: the on-screen size grows at an even rate,
 * then brakes into the mark over the last 15% (quadratic, power2.out-like, with
 * no jolt where the two parts meet). The truck still moves along its lane: only
 * the timing changes, not the path.
 */
export function depthScale(kStart: number, u: number) {
  const t = Math.min(1, Math.max(0, u));
  const v = 1 / (SETTLE + (1 - SETTLE) / 2); // cruising rate, so that g(1) = 1
  const g =
    t <= SETTLE
      ? v * t
      : v * SETTLE + v * (t - SETTLE) - (v * (t - SETTLE) ** 2) / (2 * (1 - SETTLE));
  return kStart + (1 - kStart) * g;
}

/** Headlight bloom: grows about the point between the two headlights (relative to the glow crop). */
const G = MOTION.plates["05-glow-lights"];
export const BOOST_ORIGIN = `${1810 - G.x}px ${845 - G.y}px`;

/** Truck group origin: the vanishing point, in plate px. */
export const ORIGIN = `${V.x}px ${V.y}px`;
