import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    // Required allowlist in Next 16. 82 keeps the sky gradients free of banding.
    qualities: [75, 82],
    // AVIF first (smallest), WebP fallback.
    formats: ["image/avif", "image/webp"],
    // Two scene widths (1600 / 2560) plus one phone width. With the 1.5x DPR cap
    // (lib/sizes.ts) that covers every screen up to 1440p.
    deviceSizes: [828, 1600, 2560],
    imageSizes: [256, 384, 640],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
