// Builds everything the "driving" illusion needs from the still layers.
//
//   1. Road   — finds the painted lane dashes and amber road studs in 03-road.png,
//               fits a ground-plane perspective model to them (vanishing point,
//               dash period, paint duty, thickness), and writes "clean" road
//               plates (day + night) with the static dashes/studs painted out, so
//               moving copies can be drawn on top without doubling up.
//   2. Wheels — cuts each visible near-side wheel out of 04-truck.png (and the
//               night copy), un-squashes its ellipse into a circle texture, splits
//               it into a rotatable flat "albedo" + a static shading overlay (so
//               the lighting does not spin with the wheel), and pre-renders a
//               rotational motion-blur version.
//   3. Glow   — splits 05-glow.png into headlight cores (ride with the body) and
//               the haze/dust (drifts on its own).
//   4. Crops  — every transparent plate cropped to its content (less GPU overdraw),
//               plus a small truck alpha mask for the passing-streetlight sweep.
//
// Output: public/hero/motion/*  and  lib/motion-data.json
// Run: node scripts/make-motion.mjs   (after scripts/make-night.mjs)

import sharp from "sharp";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const heroDir = path.join(root, "public", "hero");
const outDir = path.join(heroDir, "motion");
await fs.mkdir(outDir, { recursive: true });

const W = 3061;
const H = 1312;

/* ------------------------------------------------------------------ helpers */

async function loadRGBA(file) {
  const { data, info } = await sharp(path.join(heroDir, file)).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  if (info.width !== W || info.height !== H) throw new Error(`${file}: unexpected size`);
  return data;
}
const savePNG = (buf, w, h, file, channels = 4) =>
  sharp(buf, { raw: { width: w, height: h, channels } }).png({ compressionLevel: 9, palette: false }).toFile(path.join(outDir, file));

const clamp = (v, a = 0, b = 255) => (v < a ? a : v > b ? b : v);
const smoothstep = (a, b, x) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
const median = (arr) => {
  const s = [...arr].sort((a, b) => a - b);
  return s[s.length >> 1];
};

/** Bilinear sample of an RGBA byte buffer; returns [r,g,b,a]. */
function sample(buf, w, h, x, y) {
  x = clamp(x, 0, w - 1.001);
  y = clamp(y, 0, h - 1.001);
  const x0 = x | 0, y0 = y | 0, fx = x - x0, fy = y - y0;
  const i00 = (y0 * w + x0) * 4, i10 = i00 + 4, i01 = i00 + w * 4, i11 = i01 + 4;
  const out = [0, 0, 0, 0];
  for (let c = 0; c < 4; c++) {
    out[c] =
      (buf[i00 + c] * (1 - fx) + buf[i10 + c] * fx) * (1 - fy) +
      (buf[i01 + c] * (1 - fx) + buf[i11 + c] * fx) * fy;
  }
  return out;
}

/** Box mean with an integral image (single channel float). */
function boxMean(src, w, h, r) {
  const I = new Float64Array((w + 1) * (h + 1));
  for (let y = 0; y < h; y++) {
    let row = 0;
    for (let x = 0; x < w; x++) {
      row += src[y * w + x];
      I[(y + 1) * (w + 1) + x + 1] = I[y * (w + 1) + x + 1] + row;
    }
  }
  const out = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    const y0 = Math.max(0, y - r), y1 = Math.min(h, y + r + 1);
    for (let x = 0; x < w; x++) {
      const x0 = Math.max(0, x - r), x1 = Math.min(w, x + r + 1);
      const s = I[y1 * (w + 1) + x1] - I[y0 * (w + 1) + x1] - I[y1 * (w + 1) + x0] + I[y0 * (w + 1) + x0];
      out[y * w + x] = s / ((x1 - x0) * (y1 - y0));
    }
  }
  return out;
}

function dilate(mask, w, h, r) {
  const out = new Uint8Array(w * h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      if (!mask[y * w + x]) continue;
      for (let dy = -r; dy <= r; dy++)
        for (let dx = -r; dx <= r; dx++) {
          const X = x + dx, Y = y + dy;
          if (X >= 0 && Y >= 0 && X < w && Y < h && dx * dx + dy * dy <= r * r) out[Y * w + X] = 1;
        }
    }
  return out;
}

/** 4-connected components of a mask, returns arrays of pixel indices. */
function components(mask, w, h) {
  const seen = new Uint8Array(w * h);
  const comps = [];
  const stack = [];
  for (let i = 0; i < w * h; i++) {
    if (!mask[i] || seen[i]) continue;
    const px = [];
    stack.push(i);
    seen[i] = 1;
    while (stack.length) {
      const j = stack.pop();
      px.push(j);
      const x = j % w, y = (j / w) | 0;
      for (const k of [x > 0 ? j - 1 : -1, x < w - 1 ? j + 1 : -1, y > 0 ? j - w : -1, y < h - 1 ? j + w : -1]) {
        if (k >= 0 && mask[k] && !seen[k]) {
          seen[k] = 1;
          stack.push(k);
        }
      }
    }
    comps.push(px);
  }
  return comps;
}

/* ================================================================ 1. ROAD */

const road = await loadRGBA("03-road.png");
const roadNight = await loadRGBA("03-road-night.png");

const lum = new Float32Array(W * H);
for (let i = 0; i < W * H; i++) lum[i] = (road[i * 4] + road[i * 4 + 1] + road[i * 4 + 2]) / 3;
const local = boxMean(lum, W, H, 20);

// White paint: clearly brighter than the asphalt around it and nearly grey.
const white = new Uint8Array(W * H);
for (let i = 0; i < W * H; i++) {
  const o = i * 4;
  const mx = Math.max(road[o], road[o + 1], road[o + 2]);
  const mn = Math.min(road[o], road[o + 1], road[o + 2]);
  const y = (i / W) | 0;
  if (road[o + 3] > 250 && y > 800 && lum[i] > 95 && lum[i] - local[i] > 28 && mx - mn < 40) white[i] = 1;
}

// Rough lane lines, read off the plate by eye; refined by least squares below.
const lanesGuess = [
  { a: [658, 848], b: [1815, 1106] },
  { a: [840, 840], b: [2779, 1060] },
];

function fitLine(guess) {
  let { a, b } = guess;
  let slope = (b[1] - a[1]) / (b[0] - a[0]);
  let icpt = a[1] - slope * a[0];
  let px = [];
  for (let iter = 0; iter < 3; iter++) {
    px = [];
    const n = Math.hypot(1, slope);
    for (let i = 0; i < W * H; i++) {
      if (!white[i]) continue;
      const x = i % W, y = (i / W) | 0;
      if (x < 600) continue;
      const dist = Math.abs(slope * x - y + icpt) / n;
      const tol = 3 + 0.012 * (y - 780);
      if (dist < tol) px.push(i);
    }
    let sx = 0, sy = 0, sxx = 0, sxy = 0;
    for (const i of px) {
      const x = i % W, y = (i / W) | 0;
      sx += x; sy += y; sxx += x * x; sxy += x * y;
    }
    const N = px.length;
    slope = (N * sxy - sx * sy) / (N * sxx - sx * sx);
    icpt = (sy - slope * sx) / N;
  }
  return { slope, icpt, px };
}

const fitted = lanesGuess.map(fitLine);
const [L1, L2] = fitted;
// First guess: where the two fitted lane lines cross.
let vx = (L2.icpt - L1.icpt) / (L1.slope - L2.slope);
let vy = L1.slope * vx + L1.icpt;

/** Unit direction from the vanishing point down a ray through (x, y). */
const rayDir = (x, y) => {
  const dx = x - vx, dy = y - vy, n = Math.hypot(dx, dy);
  return [dx / n, dy / n];
};

/**
 * Dashes along one lane, measured in ground depth: Z = 1 / (px below horizon).
 * For a flat road the dashes are evenly spaced in Z, so the fit is a straight
 * line: zNear_k = a + P*k, zFar_k = a + D + P*k. Returns the fit and its error.
 */
function analyseDashes(line) {
  // Lane direction: mean direction from the vanishing point to its paint pixels.
  let sx = 0, sy = 0;
  for (const i of line.px) {
    const [dx, dy] = rayDir(i % W, (i / W) | 0);
    sx += dx; sy += dy;
  }
  const n0 = Math.hypot(sx, sy);
  const ux = sx / n0, uy = sy / n0;
  // Distance along the ray for each paint pixel, bucketed to 1px.
  const ts = new Map();
  for (const i of line.px) {
    const x = i % W, y = (i / W) | 0;
    const t = Math.round((x - vx) * ux + (y - vy) * uy);
    ts.set(t, (ts.get(t) || 0) + 1);
  }
  const keys = [...ts.keys()].sort((a, b) => a - b);
  const runs = [];
  let cur = null;
  for (const t of keys) {
    if (cur && t - cur.t1 <= Math.max(3, 0.03 * t)) {
      cur.t1 = t;
      cur.n += ts.get(t);
    } else {
      if (cur) runs.push(cur);
      cur = { t0: t, t1: t, n: ts.get(t) };
    }
  }
  if (cur) runs.push(cur);
  const candidates = runs
    .filter((r) => r.t1 - r.t0 >= 8 && r.t0 > 0)
    .map((r) => ({
      zNear: 1 / (r.t1 * uy),
      zFar: 1 / (r.t0 * uy),
      thick: r.n / (r.t1 - r.t0 + 1),
      dyMid: ((r.t0 + r.t1) / 2) * uy,
    }));
  // Real dashes all have about the same length in Z; studs and gravel specks are far shorter.
  const typical = median(candidates.map((d) => d.zFar - d.zNear));
  const dashes = candidates.filter((d) => d.zFar - d.zNear > 0.5 * typical).sort((a, b) => a.zNear - b.zNear);
  const gaps = [];
  for (let k = 1; k < dashes.length; k++) gaps.push(dashes[k].zNear - dashes[k - 1].zNear);
  const guess = median(gaps);
  const ks = dashes.map((d) => Math.round((d.zNear - dashes[0].zNear) / guess));
  // Joint least squares: shared slope P, offsets a (near ends) and b (far ends).
  const N = dashes.length;
  const mk = ks.reduce((s, k) => s + k, 0) / N;
  const mn = dashes.reduce((s, d) => s + d.zNear, 0) / N;
  const mf = dashes.reduce((s, d) => s + d.zFar, 0) / N;
  let sxy = 0, sxx = 0;
  dashes.forEach((d, i) => {
    const k = ks[i] - mk;
    sxy += k * (d.zNear - mn) + k * (d.zFar - mf);
    sxx += 2 * k * k;
  });
  const period = sxy / sxx;
  const a = mn - period * mk;
  const b = mf - period * mk;
  let err = 0;
  dashes.forEach((d, i) => {
    err += (d.zNear - (a + period * ks[i])) ** 2 + (d.zFar - (b + period * ks[i])) ** 2;
  });
  err = Math.sqrt(err / (2 * N)) / period;
  const duty = (b - a) / period;
  const phase = ((a % period) + period) % period;
  // Perpendicular paint thickness grows with 1/Z; detection misses the soft edges, so widen a little.
  const thick = median(dashes.map((d) => d.thick / d.dyMid)) * 1.3;
  const zMaxSeen = Math.max(...dashes.map((d) => d.zFar));
  return { ux, uy, period, duty, phase, thick, zMax: zMaxSeen, count: N, err };
}

// Refine the vanishing point: the true one makes the dashes evenly spaced in Z
// on both lanes at once. Kept close to the line intersection: the plate is a
// generated image, and a wider search starts trading the horizon for spacing.
{
  const v0 = [vx, vy];
  let best = { e: Infinity, x: vx, y: vy };
  for (let dx = -10; dx <= 10; dx += 0.5)
    for (let dy = -5; dy <= 5; dy += 0.5) {
      vx = v0[0] + dx;
      vy = v0[1] + dy;
      const e = fitted.map(analyseDashes).reduce((s, l) => s + l.err, 0);
      if (e < best.e) best = { e, x: vx, y: vy };
    }
  vx = best.x;
  vy = best.y;
  console.log(
    `vanishing point ${v0[0].toFixed(1)},${v0[1].toFixed(1)} -> refined ${vx.toFixed(1)},${vy.toFixed(1)} (spacing error ${(best.e * 50).toFixed(2)}% of a period)`,
  );
}

const lanes = fitted.map(analyseDashes);
// Paint colour of the dashes (day/night) for the DOM copies.
function paintColour(buf, pxs) {
  const s = [0, 0, 0];
  for (const i of pxs) for (let c = 0; c < 3; c++) s[c] += buf[i * 4 + c];
  return s.map((v) => Math.round(v / pxs.length));
}
const allDashPx = [...L1.px, ...L2.px];
const dashDay = paintColour(road, allDashPx);
const dashNight = paintColour(roadNight, allDashPx);
lanes.forEach((l, k) =>
  console.log(
    `lane ${k + 1}: ${l.count} dashes, period ${l.period.toExponential(3)}, duty ${l.duty.toFixed(2)}, thick ${l.thick.toFixed(4)}, spacing error ${(l.err * 100).toFixed(2)}%`,
  ),
);

// Amber road studs: small, saturated, bright blobs (the long yellow edge lines are excluded by size).
const amber = new Uint8Array(W * H);
for (let i = 0; i < W * H; i++) {
  const o = i * 4;
  const r = road[o], g = road[o + 1], b = road[o + 2];
  if (road[o + 3] > 250 && r > 110 && r - b > 55 && g > 60) amber[i] = 1;
}
const studBlobs = components(amber, W, H)
  .map((px) => {
    let sx = 0, sy = 0, x0 = W, x1 = 0, y0 = H, y1 = 0;
    for (const i of px) {
      const x = i % W, y = (i / W) | 0;
      sx += x; sy += y;
      x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
    }
    return { px, cx: sx / px.length, cy: sy / px.length, w: x1 - x0 + 1, h: y1 - y0 + 1 };
  })
  // Real studs are short and compact; the right-hand edge line breaks into thin slivers (h <= 3)
  // far to the right, so keep only the left half of the road.
  .filter((b) => b.px.length >= 7 && b.px.length < 400 && b.h >= 2 && b.w <= 40 && b.cx < 1600 && b.cy > vy + 60);

// Group studs by the ray they sit on: sort by angle from the vanishing point,
// split wherever consecutive angles jump.
const studLines = [];
for (const b of studBlobs
  .map((b) => ({ ...b, ang: Math.atan2(b.cy - vy, b.cx - vx) }))
  .sort((a, b) => a.ang - b.ang)) {
  const last = studLines[studLines.length - 1];
  if (last && b.ang - last.ang < 0.12) {
    last.blobs.push(b);
    last.ang = b.ang;
  } else studLines.push({ ang: b.ang, blobs: [b] });
}
const period = lanes.reduce((s, l) => s + l.period, 0) / lanes.length;
const studs = studLines.map((l) => {
  const ux = l.blobs.reduce((s, b) => s + rayDir(b.cx, b.cy)[0], 0) / l.blobs.length;
  const uy = l.blobs.reduce((s, b) => s + rayDir(b.cx, b.cy)[1], 0) / l.blobs.length;
  const n = Math.hypot(ux, uy);
  let cs = 0, sn = 0;
  for (const b of l.blobs) {
    const z = 1 / (b.cy - vy);
    const ang = (2 * Math.PI * (z % period)) / period;
    cs += Math.cos(ang);
    sn += Math.sin(ang);
  }
  return {
    ux: ux / n,
    uy: uy / n,
    phase: ((Math.atan2(sn, cs) / (2 * Math.PI)) * period + period) % period,
    size: median(l.blobs.map((b) => b.w / (b.cy - vy))),
    zMax: Math.max(...l.blobs.map((b) => 1 / (b.cy - vy))),
    count: l.blobs.length,
  };
});
studs.forEach((s, k) => console.log(`stud line ${k + 1}: ${s.count} studs`));
const studColour = paintColour(road, studBlobs.flatMap((b) => b.px));

// Paint out dashes + studs by copying asphalt from the same ray, half a dash
// period further away (perspective-correct, so the texture scale matches).
let paint = new Uint8Array(W * H);
for (const i of allDashPx) paint[i] = 1;
for (const b of studBlobs) for (const i of b.px) paint[i] = 1;
// Catch the soft edges of the paint as well.
for (let i = 0; i < W * H; i++) {
  if (paint[i]) continue;
  const x = i % W, y = (i / W) | 0;
  if (y <= vy + 20 || x < 600) continue;
  if (white[i] || (lum[i] - local[i] > 16 && Math.abs(road[i * 4] - road[i * 4 + 2]) < 40)) {
    // only near a lane/stud line
    const near = [...fitted.map((l) => Math.abs(l.slope * x - y + l.icpt) / Math.hypot(1, l.slope))].some(
      (d) => d < 4 + 0.014 * (y - vy),
    );
    if (near) paint[i] = 1;
  }
}
paint = dilate(paint, W, H, 2);

/** Per-channel low-frequency colour of the bare asphalt (paint excluded). */
function asphaltMean(src) {
  const keep = new Float32Array(W * H);
  for (let i = 0; i < W * H; i++) keep[i] = paint[i] || src[i * 4 + 3] < 250 ? 0 : 1;
  const k = boxMean(keep, W, H, 28);
  return [0, 1, 2].map((c) => {
    const ch = new Float32Array(W * H);
    for (let i = 0; i < W * H; i++) ch[i] = src[i * 4 + c] * keep[i];
    const m = boxMean(ch, W, H, 28);
    for (let i = 0; i < W * H; i++) m[i] = k[i] > 0.02 ? m[i] / k[i] : NaN;
    return m;
  });
}

function cleanPlate(src) {
  const out = Buffer.from(src);
  const mean = asphaltMean(src);
  // Offsets in dash periods: half a period lands in the gap for dashes; studs sit
  // mid-gap, so they need the short ones.
  const tries = [0.5, -0.5, 0.2, -0.2, 0.3, -0.3, 0.12, -0.12, 0.7, -0.7, 1.2, -1.2];
  let filled = 0, missed = 0;
  for (let i = 0; i < W * H; i++) {
    if (!paint[i]) continue;
    const x = i % W, y = (i / W) | 0;
    const dy = y - vy;
    if (dy <= 4) continue;
    const z = 1 / dy;
    let ok = false;
    for (const t of tries) {
      const z2 = z + t * period;
      if (z2 <= 0) continue;
      const s = 1 / z2 / dy;
      const sx = vx + (x - vx) * s, sy = vy + (y - vy) * s;
      if (sx < 1 || sy < 1 || sx > W - 2 || sy > H - 2) continue;
      const j = (Math.round(sy) * W + Math.round(sx));
      if (paint[j] || src[j * 4 + 3] < 250) continue;
      const c = sample(src, W, H, sx, sy);
      // Re-light the copied asphalt to the brightness around the destination.
      for (let k = 0; k < 3; k++) {
        const md = mean[k][i], ms = mean[k][j];
        const shift = Number.isFinite(md) && Number.isFinite(ms) ? md - ms : 0;
        out[i * 4 + k] = clamp(Math.round(c[k] + shift));
      }
      out[i * 4 + 3] = Math.round(c[3]);
      ok = true;
      break;
    }
    ok ? filled++ : missed++;
  }
  return { out, filled, missed };
}

for (const [src, file] of [
  [road, "03-road-clean.png"],
  [roadNight, "03-road-night-clean.png"],
]) {
  const { out, filled, missed } = cleanPlate(src);
  await sharp(out, { raw: { width: W, height: H, channels: 4 } })
    .png({ compressionLevel: 9, palette: false })
    .toFile(path.join(heroDir, file));
  console.log(`wrote ${file} (painted out ${filled} px, ${missed} left)`);
}

/* ============================================================== 2. WHEELS */

// Near-side wheels, measured on 04-truck.png (image px). Front wheels rotate their
// rim + hub around the hub (the tyre ring stays from the photo). The rear duals
// have no visible hub and a deep dish that sits off-centre in perspective, so only
// the tyre ring (an annulus, inner = fraction of the radius) rotates there.
// tilt: degrees, + leans the top of the wheel to the right.
const WHEELS = [
  { id: 1, cx: 1464, cy: 894, rx: 27, ry: 64, tilt: 3.6, inner: 0 },
  { id: 2, cx: 1339, cy: 882, rx: 21, ry: 55, tilt: 4, inner: 0 },
  { id: 3, cx: 1150, cy: 861, rx: 21, ry: 72, tilt: 2, inner: 0.62 },
  { id: 4, cx: 1100, cy: 858, rx: 17, ry: 66, tilt: 2, inner: 0.62 },
];
const TEX = 256;
const R = TEX / 2;
const BLUR_DEG = 34;

const truckDay = await loadRGBA("04-truck.png");
const truckNight = await loadRGBA("04-truck-night.png");

async function gaussian(buf, sigma) {
  return new Float32Array(
    // extractChannel: sharp otherwise hands back 3-channel sRGB for 1-channel input.
    await sharp(Buffer.from(buf), { raw: { width: TEX, height: TEX, channels: 1 } }).blur(sigma).extractChannel(0).raw().toBuffer(),
  );
}

for (const wh of WHEELS) {
  const phi = (wh.tilt * Math.PI) / 180;
  const cos = Math.cos(phi), sin = Math.sin(phi);
  const toImage = (u, v) => {
    const x = u * wh.rx, y = v * wh.ry;
    return [wh.cx + x * cos - y * sin, wh.cy + x * sin + y * cos];
  };

  // Un-squash the ellipse into a circle texture.
  const day = new Float32Array(TEX * TEX * 3);
  const night = new Float32Array(TEX * TEX * 3);
  const disc = new Float32Array(TEX * TEX);
  const L = new Uint8Array(TEX * TEX);
  const M = new Uint8Array(TEX * TEX);
  for (let py = 0; py < TEX; py++)
    for (let px = 0; px < TEX; px++) {
      const u = (px + 0.5 - R) / R, v = (py + 0.5 - R) / R;
      const rho = Math.hypot(u, v);
      const i = py * TEX + px;
      if (rho > 1) continue;
      disc[i] = (1 - smoothstep(0.86, 1, rho)) * (wh.inner ? smoothstep(wh.inner - 0.08, wh.inner + 0.04, rho) : 1);
      const [ix, iy] = toImage(u, v);
      const d = sample(truckDay, W, H, ix, iy);
      const n = sample(truckNight, W, H, ix, iy);
      for (let c = 0; c < 3; c++) {
        day[i * 3 + c] = d[c];
        night[i * 3 + c] = n[c];
      }
      L[i] = clamp(Math.round((d[0] + d[1] + d[2]) / 3));
      M[i] = 255;
    }

  // Low-frequency lighting (normalised convolution inside the disc).
  const bl = await gaussian(L, TEX * 0.09);
  const bm = await gaussian(M, TEX * 0.09);
  const shade = new Float32Array(TEX * TEX);
  const vals = [];
  for (let i = 0; i < TEX * TEX; i++) {
    if (!M[i]) continue;
    shade[i] = bl[i] / Math.max(1, bm[i]);
    vals.push(shade[i]);
  }
  vals.sort((a, b) => a - b);
  const sMax = vals[Math.floor(vals.length * 0.97)];
  const sFloor = sMax * 0.22;

  // Flat (lighting-free) textures that can rotate; the shading stays put.
  const flat = (src) => {
    const out = new Float32Array(TEX * TEX * 3);
    for (let i = 0; i < TEX * TEX; i++) {
      if (!M[i]) continue;
      const g = sMax / Math.max(sFloor, shade[i]);
      for (let c = 0; c < 3; c++) out[i * 3 + c] = Math.min(255, src[i * 3 + c] * g);
    }
    return out;
  };
  const flatDay = flat(day);
  const flatNight = flat(night);

  // Rotational motion blur: average of the flat texture over +-BLUR_DEG/2.
  const spinBlur = (src) => {
    const out = new Float32Array(TEX * TEX * 3);
    const steps = 21;
    for (let py = 0; py < TEX; py++)
      for (let px = 0; px < TEX; px++) {
        const i = py * TEX + px;
        if (!M[i]) continue;
        const u = px + 0.5 - R, v = py + 0.5 - R;
        const acc = [0, 0, 0];
        let n = 0;
        for (let s = 0; s < steps; s++) {
          const a = (((s / (steps - 1)) - 0.5) * BLUR_DEG * Math.PI) / 180;
          const ca = Math.cos(a), sa = Math.sin(a);
          const X = u * ca - v * sa + R - 0.5, Y = u * sa + v * ca + R - 0.5;
          const xi = Math.round(X), yi = Math.round(Y);
          if (xi < 0 || yi < 0 || xi >= TEX || yi >= TEX || !M[yi * TEX + xi]) continue;
          // bilinear on the float texture
          const x0 = Math.floor(X), y0 = Math.floor(Y), fx = X - x0, fy = Y - y0;
          for (let c = 0; c < 3; c++) {
            const g = (xx, yy) => src[(clamp(yy, 0, TEX - 1) * TEX + clamp(xx, 0, TEX - 1)) * 3 + c];
            acc[c] += (g(x0, y0) * (1 - fx) + g(x0 + 1, y0) * fx) * (1 - fy) + (g(x0, y0 + 1) * (1 - fx) + g(x0 + 1, y0 + 1) * fx) * fy;
          }
          n++;
        }
        for (let c = 0; c < 3; c++) out[i * 3 + c] = n ? acc[c] / n : src[i * 3 + c];
      }
    return out;
  };

  const toRGBA = (src) => {
    const out = Buffer.alloc(TEX * TEX * 4);
    for (let i = 0; i < TEX * TEX; i++) {
      for (let c = 0; c < 3; c++) out[i * 4 + c] = clamp(Math.round(src[i * 3 + c]));
      out[i * 4 + 3] = clamp(Math.round(disc[i] * 255));
    }
    return out;
  };
  const shadeOverlay = Buffer.alloc(TEX * TEX * 4);
  for (let i = 0; i < TEX * TEX; i++) {
    if (!M[i]) continue;
    const s = Math.max(sFloor, shade[i]) / sMax;
    shadeOverlay[i * 4 + 3] = clamp(Math.round(disc[i] * (1 - Math.min(1, s)) * 255));
  }

  await Promise.all([
    savePNG(toRGBA(flatDay), TEX, TEX, `wheel-${wh.id}.png`),
    savePNG(toRGBA(spinBlur(flatDay)), TEX, TEX, `wheel-${wh.id}-blur.png`),
    savePNG(toRGBA(flatNight), TEX, TEX, `wheel-${wh.id}-night.png`),
    savePNG(toRGBA(spinBlur(flatNight)), TEX, TEX, `wheel-${wh.id}-night-blur.png`),
    savePNG(shadeOverlay, TEX, TEX, `wheel-${wh.id}-shade.png`),
  ]);
  console.log(`wrote wheel-${wh.id} (centre ${wh.cx},${wh.cy}, ellipse ${wh.rx}x${wh.ry}, tilt ${wh.tilt}deg)`);
}

/* ================================================================ 3. GLOW */

const glow = await loadRGBA("05-glow.png");
const coreMask = new Uint8Array(W * H);
for (let i = 0; i < W * H; i++) {
  const o = i * 4;
  const l = ((glow[o] + glow[o + 1] + glow[o + 2]) / 765) * (glow[o + 3] / 255);
  coreMask[i] = clamp(Math.round(smoothstep(0.42, 0.72, l) * 255));
}
const coreSoft = await sharp(Buffer.from(coreMask), { raw: { width: W, height: H, channels: 1 } }).blur(5).extractChannel(0).raw().toBuffer();
const lights = Buffer.from(glow);
const haze = Buffer.from(glow);
for (let i = 0; i < W * H; i++) {
  const m = coreSoft[i] / 255;
  lights[i * 4 + 3] = Math.round(glow[i * 4 + 3] * m);
  haze[i * 4 + 3] = Math.round(glow[i * 4 + 3] * (1 - m));
}
for (const [buf, file] of [
  [lights, "05-glow-lights.png"],
  [haze, "05-glow-haze.png"],
]) {
  await sharp(buf, { raw: { width: W, height: H, channels: 4 } }).png({ compressionLevel: 9, palette: false }).toFile(path.join(heroDir, file));
  console.log(`wrote ${file}`);
}

/* ================================================================ 5. CROPS */

// Every transparent plate cropped to its content (+ pad). Most of each plate is
// empty, but the GPU would still blend all of it every frame; the crops are
// placed back at the same plate-pixel position, so alignment is unchanged.
const cropDir = path.join(heroDir, "crop");
await fs.mkdir(cropDir, { recursive: true });
const CROP_GROUPS = [
  ["02-skyline.png", "02-skyline-night.png"],
  ["03-road-clean.png", "03-road-night-clean.png"],
  ["03-road.png", "03-road-night.png"], // original road with its painted dashes (used while DRIVE_FX is off)
  ["04-truck.png", "04-truck-night.png"],
  ["05-glow-lights.png"],
  ["05-glow-haze.png"],
];
const plates = {};
for (const group of CROP_GROUPS) {
  let x0 = W, y0 = H, x1 = 0, y1 = 0;
  for (const f of group) {
    const buf = await loadRGBA(f);
    for (let i = 0; i < W * H; i++) {
      if (buf[i * 4 + 3] <= 4) continue;
      const x = i % W, y = (i / W) | 0;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
    }
  }
  const pad = 2;
  x0 = Math.max(0, x0 - pad); y0 = Math.max(0, y0 - pad);
  x1 = Math.min(W - 1, x1 + pad); y1 = Math.min(H - 1, y1 + pad);
  const box = { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
  for (const f of group) {
    const key = f.replace(".png", "");
    await sharp(path.join(heroDir, f))
      .extract({ left: box.x, top: box.y, width: box.w, height: box.h })
      .png({ compressionLevel: 9, palette: false })
      .toFile(path.join(cropDir, f));
    plates[key] = box;
    console.log(`crop ${f}: ${box.w}x${box.h} at ${box.x},${box.y} (${((100 * box.w * box.h) / (W * H)).toFixed(0)}% of the plate)`);
  }
}
// Streetlight mask, cropped to the truck.
{
  const t = plates["04-truck"];
  await sharp(path.join(heroDir, "04-truck.png"))
    .extract({ left: t.x, top: t.y, width: t.w, height: t.h })
    .ensureAlpha()
    .extractChannel(3)
    .resize(Math.round(t.w / 2), Math.round(t.h / 2))
    .toBuffer()
    .then((a) =>
      sharp({ create: { width: Math.round(t.w / 2), height: Math.round(t.h / 2), channels: 3, background: "#ffffff" } })
        .joinChannel(a)
        .png({ compressionLevel: 9 })
        .toFile(path.join(outDir, "truck-mask.png")),
    );
}

/* ================================================================ DATA */

const data = {
  image: { w: W, h: H },
  vanish: { x: +vx.toFixed(2), y: +vy.toFixed(2) },
  period,
  lanes: lanes.map((l) => ({
    period: l.period,
    ux: +l.ux.toFixed(5),
    uy: +l.uy.toFixed(5),
    phase: l.phase,
    duty: +l.duty.toFixed(3),
    thick: +l.thick.toFixed(5),
    zMax: l.zMax,
  })),
  studs: studs.map((s) => ({ ux: +s.ux.toFixed(5), uy: +s.uy.toFixed(5), phase: s.phase, size: +s.size.toFixed(5), zMax: s.zMax })),
  colours: { dashDay, dashNight, stud: studColour },
  wheel: { tex: TEX },
  plates,
  wheels: WHEELS,
};
await fs.writeFile(path.join(root, "lib", "motion-data.json"), JSON.stringify(data, null, 2));
console.log("wrote lib/motion-data.json");
