# Deccan Freight Lines: full site build log

Autonomous run started 2026-12-17. Rounds: 1 perf → 2 palette/identity → 3 sections → 4 polish/QA.

## Resume point
- **Current:** Rounds 1–2 done (committed). Next is Round 3 (sections).
- If interrupted: check `git log`. Every finished round has its own commit. Restart the first round without a commit.
- Test scripts live in the session scratchpad (perf.py, layers.py, prof.py, shots.py). They are throwaway; the method is described below.

---

## Round 1: kill the scroll lag ✅

### How it was measured
- Production build (`next build && next start`), headless Chromium driven by Playwright, on this PC (i5-6500T, Intel HD 530).
- "GPU on" uses the real HD 530 (`--use-angle=d3d11 --enable-gpu`); "GPU off" uses `--disable-gpu`, which is software rendering.
- Vsync and the frame-rate cap are disabled, so every frame shows its true cost instead of waiting for the display.
- The script scrolls the whole hero (2,160 px at 1080p) in 5 s with wheel events through Lenis, while moving the pointer the way a real mouse does.
- It records rAF frame times, long tasks (PerformanceObserver) and a Chrome trace.
- Runs vary by about ±3 ms p95 on this machine, so the key configuration was run 3 times.

### Top costs BEFORE (trace + CPU profile, 1920×1080, GPU on)
1. **Long frames of 220–590 ms during scroll.** The worst was a 414 ms long task at 1512×982. Inside them were `ScrollLayer` and a forced layout within the GSAP tick.
2. **`window.scrollTo` forced a synchronous style/layout pass every frame:** 686 ms self time in a 6 s scroll. GSAP wrote styles first and then Lenis scrolled, so Chrome had to recalculate layout in the middle of the frame.
3. **About 108 viewports of composited layer area.** Each frame composited about 108 screens' worth of layers (24 layers):
   - The TRANSPORT word's SVG had `overflow: visible`, which made Chrome size its layer at **13,439 × 7,956 px**, or 51 viewports.
   - Two portrait-only "road floor" strips (9,061 × 4,000 each) were built on desktop as well, where they are always off-screen.
   - The film grain was a layer 4 viewports in size, animated forever.
4. **The navbar's `backdrop-filter: blur(14px) saturate(1.2)`** over layers that move every frame.
5. **Pointer parallax kept writing to the same big layers while the scroll story was moving them.** That meant two writers per frame.

### What I changed (scene, timing and truck path untouched)
| Fix | Why |
|---|---|
| Lenis runs **first** in the GSAP ticker (`gsap.ticker.add(tick, false, true)`) | `scrollTo` happens before GSAP writes styles, so there is no forced layout. `scrollTo` cost dropped from 686 ms to 170 ms per run |
| `.l-word { contain: paint }` | Clips the word's layer to the stage, which already clips it. The layer went from 13,439×7,956 to 1,920×1,080 |
| `.road-floor` hidden in landscape | Removes two huge layers on desktop. Portrait is unchanged |
| Grain is static and viewport-sized | Removes a 4-viewport animated layer |
| Navbar is solid `rgb(28 27 31 / .86)`, with no blur | Ends per-frame backdrop re-sampling |
| Pointer parallax pauses while scrolling (180 ms after the last scroll event) and when the hero is off-screen | One writer per frame |
| `will-change` removed from `.scene-layer` (kept on the inner moving layers). On touch screens the background layers also drop it after the intro | Fewer promoted layers |
| Images: AVIF + WebP at 1600 / 2560 (plus 828 for phones), DPR capped at about 1.5 through `sizes` (`lib/sizes.ts`) | Fewer pixels to download and decode on 2×/3× screens |
| The intro waits until **every** scene plate (night copies too) is decoded with `img.decode()` (2.5 s cap) | The evening → night crossfade never stalls on a first-time decode |
| Lenis `lerp` 0.1 → 0.09 | A slightly softer glide |
| Layers composited: 24 / about 108 viewports → 20 / **18.7 viewports** | Measured with the CDP LayerTree at 30% scroll |

### BEFORE vs AFTER (production, hero scroll, frame time in ms)
| Viewport | GPU | p50 before → after | p95 before → after | Worst frame before → after | Long tasks >50 ms before → after |
|---|---|---|---|---|---|
| 1920×1080 | on (HD 530) | 3.3–5.4 → 3.9–4.2 | 8.6–13.3 → **10.3–13.5** | 219–342 → **18.7–47** | 1–7 (max 156 ms) → **0** |
| 1512×982 | on (HD 530) | 3.1 → 4.0 | 10.5 → **13.8** | 589 → **18.7** | 9 (max 414 ms) → **0** |
| 1920×1080 | off (software) | 14.1 → 8.6 | 30.4 → 28.7 | 269 → **31** | 5 (max 181 ms) → **0** |
| 1512×982 | off (software) | 12.2 → 9.3 | 19.4 → 22.3 | 57 → 32 | 0 → 0 |

**Reading it honestly:**
- The average frame was never the problem: p95 was already under 16.7 ms and stays in the same noisy 9–14 ms band.
- The lag you felt came from the **spikes**: frames of 200–590 ms and long tasks of up to 414 ms. These are gone, with **0 long tasks in every run** and a worst frame of about 19 ms on GPU.
- Target met at both desktop sizes: p95 ≤ 16.7 ms and no long tasks over 50 ms.
- GPU-off (software rendering) still runs about 22–29 ms p95. This configuration isn't used on your PC, which has the HD 530.

### Problems + fixes along the way
- The first trace setup (all cc/gpu/viz categories) produced 385 MB trace files, which is too much for 8 GB of RAM. I cut it to the timeline categories only.
- One of my "after" runs was slowed down by the test script itself: it read `scrollY` inside rAF, which forces layout. I fixed the script and re-ran, and excluded that run from the table.

### Notes for later rounds
- Natural Earth's India point-of-view layer was chosen for the map (Round 3). It is public domain and shows India's official boundary, with all of J&K and Ladakh. The northernmost point is at 37.05°N, as on Survey of India maps.
- All 5 new images have the Gemini sparkle about 3–6% from the right edge and 6–10% from the bottom. Crop plan: 7% off the right and 7% off the bottom, which keeps the aspect ratio.

---

## Round 2: colour + identity (the night run) ✅

**Story:** dusk (hero) → the night run (middle sections) → delivered by dawn (footer).

### What I did
- **Sampled the palette from the images**, not from imagination. I used median-cut clusters and medians of warm "lamp" pixels from the hero night plates, `hub-night.png`, `dawn-highway.png` and `driver-cab.png`. The full table with the source of every hex is in `deccan-hero/palette.md`.
  - Night ink `#0F1925` (top of the night sky), night-2 `#17212F`, line `#263142`.
  - **Sodium `#F0A315`** (the highway lamps in driver-cab) is the only accent: CTAs, route lines and key numbers.
  - Lamp `#ECB97C` and hub light `#DBA166` for soft glows. Dusk mauve `#7E7881` and dusk peach `#B69887` (evening horizon) for edge gradients only.
  - Milestone white `#EDEAE4` and milestone yellow `#F5CB2E`: these come from the real NH stones, not the images, and appear on section markers only.
  - Dawn peach `#DABDAA` and dawn gold `#E8AB78`, for the footer only.
  - Text: paper `#F1EAE0` (14.8:1 on night) and muted warm grey `#A89E94` (6.7:1).
- **Tokens:** CSS variables plus the Tailwind v4 `@theme` (`bg-ink`, `text-muted`, `text-sodium`, `bg-night-2`, `ring-line`…).
- **Type:**
  - League Gothic stays for big words.
  - Satoshi for UI.
  - **IBM Plex Mono** added with `next/font` (`--font-mono`), used only for data: the hero stats, IDs, km and specs.
- **Milestone stone component** (`<Milestone n="01" />`): a rounded-top white stone with a yellow cap. "HYD" is on the cap and the number in mono below.
- **Hero chrome:**
  - Navbar: solid night-ink pill, a sodium "lamp" dot, and the new links Services, Network, Fleet, Track and Contact.
  - Links scroll via Lenis (`lib/scroll.ts`, offset for the navbar), and the active section is highlighted with a sodium dot.
  - Mobile gets a menu button with a dropdown that closes on Escape.
  - Buttons are sodium. Stats use mono. The night copy and labels use the warm muted grey. The portrait scrim is now night ink.
- **`/styleguide` page** (noindex): swatches with their sources, type specimens, the milestone stones, a sample route line and a button. It's good B-roll for the video.

### Decisions
- Kept the scene's own vignettes and gradients untouched (rule 6). Only UI colours changed.
- Mauve contrast is only 4.1:1, so it's used for gradients, never for text.

### Problems + fixes
- **The menu button showed on desktop.** My custom CSS was unlayered, so it beat Tailwind's `md:hidden`. I moved the component CSS into `@layer components`.
- **A stale `next start` from Round 1 was still holding port 3123** and served the old build, which caused 500 errors. Stopping the background task doesn't kill the node child, so tests now kill whatever is listening on the port first.

### Contact sheets
`contact-sheets/round2-hero-desktop.jpg`, `round2-hero-mobile.jpg`, `round2-palette-styleguide.jpg`, `round2-mobile-menu.jpg`
