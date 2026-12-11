# Deccan Freight Lines — animated transport hero

A scroll-driven, award-style hero for a premium Hyderabad trucking company (transport niche practice).

## Stack

- Next.js (App Router, TypeScript)
- Tailwind CSS
- GSAP + ScrollTrigger
- Lenis smooth scroll
- Nano Banana generated image layers (sky, skyline, road, truck, glow), pre-graded for day and night

## Run it

```bash
cd deccan-hero
npm install
npm run dev
```

Then open the localhost link printed in the terminal.

## Scroll story

1. The camera and road stay still. A small truck sits far away on the horizon, and its headlights flicker on.
2. As you scroll, the truck drives in from the horizon toward the camera, staying in its lane.
3. The giant TRANSPORT word sinks behind the scene and fades out.
4. The scene crossfades from evening to night, and the night copy and CTA take over.

Only transform and opacity are animated, so it holds 60fps on low-end PCs. Reduced-motion users get the final evening frame.
