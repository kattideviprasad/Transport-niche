/**
 * Section images: ../images/*.png -> public/site/<name>-<w>.{avif,webp}
 *
 * 1. Crop the Gemini sparkle out. It sits 3-6% from the right edge and 6-10%
 *    from the bottom in all five images, so 7% comes off the right and the
 *    bottom. Same fraction on both axes = same aspect ratio, same composition.
 * 2. Two widths (1200 / 2400, never upscaled), AVIF + WebP.
 * 3. lib/site-images.json: intrinsic sizes for width/height (no layout shift).
 *
 * Usage: node scripts/prep-images.mjs
 */
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const SRC = path.resolve("../images");
const OUT = path.resolve("public/site");
const CROP = 0.07;
const WIDTHS = [1200, 2400];
fs.mkdirSync(OUT, { recursive: true });

const manifest = {};
for (const file of fs.readdirSync(SRC).filter((f) => f.endsWith(".png"))) {
  const name = path.basename(file, ".png");
  const img = sharp(path.join(SRC, file));
  const { width, height } = await img.metadata();
  const w = Math.round(width * (1 - CROP));
  const h = Math.round(height * (1 - CROP));
  const cropped = await img.extract({ left: 0, top: 0, width: w, height: h }).removeAlpha().toBuffer();
  const sizes = [];
  for (const target of WIDTHS) {
    const tw = Math.min(target, w);
    const resized = sharp(cropped).resize({ width: tw });
    await resized.clone().avif({ quality: 52, effort: 4 }).toFile(path.join(OUT, `${name}-${target}.avif`));
    await resized.clone().webp({ quality: 76 }).toFile(path.join(OUT, `${name}-${target}.webp`));
    sizes.push(tw);
  }
  // Tiny blurred placeholder colour: the image's average.
  const { dominant } = await sharp(cropped).stats();
  manifest[name] = { w, h, widths: WIDTHS, bg: `rgb(${dominant.r} ${dominant.g} ${dominant.b})` };
  console.log(name, `${width}x${height} -> ${w}x${h}`, sizes.join("/"));
}
fs.writeFileSync(path.resolve("lib/site-images.json"), JSON.stringify(manifest, null, 2));
