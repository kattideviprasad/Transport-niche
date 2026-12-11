// Builds night copies of the hero layers from the evening originals.
//
// Instead of guessing a grade, the colour shift is measured: for every layer we
// take the pixels where that layer is visible (nothing in front of it) in both
// reference-evening.jpg and reference-night.jpg, and fit the evening -> night
// mapping. Then a small navy/desaturation push is added on top, and bright
// pixels (skyline windows, truck lamps) are kept lit.
//
// Run: node scripts/make-night.mjs

import sharp from "sharp";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dir = path.join(root, "public", "hero");
const W = 3061;
const H = 1312;
const N = W * H;

async function load(file, alpha) {
  let img = sharp(path.join(dir, file));
  img = alpha ? img.ensureAlpha() : img.removeAlpha();
  const { data, info } = await img.raw().toBuffer({ resolveWithObject: true });
  if (info.width !== W || info.height !== H) {
    throw new Error(`${file} is ${info.width}x${info.height}, expected ${W}x${H}`);
  }
  return data;
}

const clamp = (v) => (v < 0 ? 0 : v > 255 ? 255 : v);
const smoothstep = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const luma = (r, g, b) => (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;

const [sky, skyline, road, truck, glow, refDay, refNight] = await Promise.all([
  load("01-sky.jpg", false),
  load("02-skyline.png", true),
  load("03-road.png", true),
  load("04-truck.png", true),
  load("05-glow.png", true),
  load("reference-evening.jpg", false),
  load("reference-night.jpg", false),
]);

const A = (buf, i) => buf[i * 4 + 3];

// Where each layer is the front-most thing in the reference photos.
const visible = {
  sky: (i) => A(skyline, i) < 5 && A(road, i) < 5 && A(truck, i) < 5 && A(glow, i) < 5,
  skyline: (i) => A(skyline, i) > 250 && A(road, i) < 5 && A(truck, i) < 5 && A(glow, i) < 5,
  road: (i) => A(road, i) > 250 && A(truck, i) < 5 && A(glow, i) < 5,
  truck: (i) => A(truck, i) > 250 && A(glow, i) < 5,
};

/** Least-squares night = a * day + b, per channel, over visible pixels. */
function fitAffine(isVisible) {
  const s = [0, 1, 2].map(() => ({ n: 0, x: 0, y: 0, xx: 0, xy: 0 }));
  for (let i = 0; i < N; i++) {
    if (!isVisible(i)) continue;
    for (let c = 0; c < 3; c++) {
      const x = refDay[i * 3 + c];
      const y = refNight[i * 3 + c];
      const t = s[c];
      t.n++; t.x += x; t.y += y; t.xx += x * x; t.xy += x * y;
    }
  }
  return s.map(({ n, x, y, xx, xy }) => {
    const a = (n * xy - x * y) / (n * xx - x * x);
    return { a, b: (y - a * x) / n };
  });
}

// Extra push towards a cool navy night on top of the measured fit.
const NAVY = [0.93, 0.97, 1.07];
function grade(r, g, b, fit, desat) {
  let R = (fit[0].a * r + fit[0].b) * NAVY[0];
  let G = (fit[1].a * g + fit[1].b) * NAVY[1];
  let B = (fit[2].a * b + fit[2].b) * NAVY[2];
  const l = 0.2126 * R + 0.7152 * G + 0.0722 * B;
  R = l + (R - l) * (1 - desat);
  G = l + (G - l) * (1 - desat);
  B = l + (B - l) * (1 - desat);
  return [R, G, B];
}

async function writeLayer(file, src, fit, { desat, keepLitFrom, keepLitTo }) {
  const out = Buffer.alloc(N * 4);
  for (let i = 0; i < N; i++) {
    const o = i * 4;
    const r = src[o], g = src[o + 1], b = src[o + 2];
    let [R, G, B] = grade(r, g, b, fit, desat);
    // Lit windows and lamps stay lit (slightly warmer than by day).
    const lit = smoothstep(keepLitFrom, keepLitTo, luma(r, g, b));
    if (lit > 0) {
      R += (r * 1.06 - R) * lit;
      G += (g * 1.0 - G) * lit;
      B += (b * 0.92 - B) * lit;
    }
    out[o] = clamp(Math.round(R));
    out[o + 1] = clamp(Math.round(G));
    out[o + 2] = clamp(Math.round(B));
    out[o + 3] = src[o + 3];
  }
  await sharp(out, { raw: { width: W, height: H, channels: 4 } })
    // palette: false — sharp's "effort" option would silently quantise to 256 colours.
    .png({ compressionLevel: 9, palette: false })
    .toFile(path.join(dir, file));
  console.log("wrote", file, fit.map((f) => `a=${f.a.toFixed(3)} b=${f.b.toFixed(1)}`).join(" | "));
}

// ---- Sky: per-row transfer so the horizon keeps its last orange band. ----
async function writeSky() {
  const sum = Array.from({ length: H }, () => ({ n: 0, d: [0, 0, 0], m: [0, 0, 0] }));
  for (let i = 0; i < N; i++) {
    if (!visible.sky(i)) continue;
    const row = sum[(i / W) | 0];
    row.n++;
    for (let c = 0; c < 3; c++) {
      row.d[c] += refDay[i * 3 + c];
      row.m[c] += refNight[i * 3 + c];
    }
  }
  // Ratio per row; rows hidden behind the city/road inherit the nearest row above.
  let ratio = sum.map((r) => (r.n > 40 ? r.d.map((d, c) => (r.m[c] + 1) / (d + 1)) : null));
  let last = ratio.find(Boolean);
  ratio = ratio.map((r) => (r ? (last = r) : last));
  // Smooth over +-16 rows so no banding.
  const smooth = ratio.map((_, y) => {
    const acc = [0, 0, 0];
    let n = 0;
    for (let k = Math.max(0, y - 16); k <= Math.min(H - 1, y + 16); k++) {
      for (let c = 0; c < 3; c++) acc[c] += ratio[k][c];
      n++;
    }
    return acc.map((v) => v / n);
  });

  // Find the moon: brightest visible pixel in the upper half of the night sky.
  let moon = { i: 0, l: 0 };
  for (let i = 0; i < W * (H >> 1); i++) {
    if (!visible.sky(i)) continue;
    const l = refNight[i * 3] + refNight[i * 3 + 1] + refNight[i * 3 + 2];
    if (l > moon.l) moon = { i, l };
  }
  const mx = moon.i % W, my = (moon.i / W) | 0, MR = 90;

  const out = Buffer.alloc(N * 3);
  for (let i = 0; i < N; i++) {
    const y = (i / W) | 0, x = i % W;
    const k = smooth[y];
    let R = sky[i * 3] * k[0], G = sky[i * 3 + 1] * k[1], B = sky[i * 3 + 2] * k[2];
    // Lift the moon (and its soft halo) straight from the night reference.
    if (Math.abs(x - mx) < MR && Math.abs(y - my) < MR) {
      const nR = refNight[i * 3], nG = refNight[i * 3 + 1], nB = refNight[i * 3 + 2];
      // Only the crescent and its immediate glow, not the surrounding sky patch.
      const w = smoothstep(14, 55, (nR + nG + nB) / 3 - (R + G + B) / 3) *
        (1 - smoothstep(MR * 0.4, MR * 0.8, Math.hypot(x - mx, y - my)));
      R += (nR - R) * w; G += (nG - G) * w; B += (nB - B) * w;
    }
    out[i * 3] = clamp(Math.round(R));
    out[i * 3 + 1] = clamp(Math.round(G));
    out[i * 3 + 2] = clamp(Math.round(B));
  }
  await sharp(out, { raw: { width: W, height: H, channels: 3 } })
    .jpeg({ quality: 90, mozjpeg: true, chromaSubsampling: "4:4:4" })
    .toFile(path.join(dir, "01-sky-night.jpg"));
  console.log(`wrote 01-sky-night.jpg (moon at ${mx},${my})`);
}

await writeSky();
await writeLayer("02-skyline-night.png", skyline, fitAffine(visible.skyline), { desat: 0.2, keepLitFrom: 0.38, keepLitTo: 0.62 });
await writeLayer("03-road-night.png", road, fitAffine(visible.road), { desat: 0.25, keepLitFrom: 0.8, keepLitTo: 0.98 });
await writeLayer("04-truck-night.png", truck, fitAffine(visible.truck), { desat: 0.18, keepLitFrom: 0.62, keepLitTo: 0.85 });
