import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    // Required allowlist in Next 16. 82 keeps the sky gradients free of banding.
    qualities: [75, 82],
    formats: ["image/webp"],
    // Source layers are 3061px wide; 2560 covers 1440p screens without shipping the original.
    deviceSizes: [640, 828, 1080, 1280, 1600, 1920, 2560, 3072],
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
