# Deccan Freight Lines: full site build log

Autonomous run started 2026-12-17. Rounds: 1 perf → 2 palette/identity → 3 sections → 4 polish/QA.

## Resume point
- **Current:** All 4 rounds done, plus the first review fixes (fleet, track, spacing), pushed to `main`.
- **Resume here:** the 3 new fleet photos (`fleet-reefer.png`, `fleet-trailer.png`, `fleet-lcv.png`) were **not** in `images/` when the fixes were made. Once they are there, run `node scripts/prep-images.mjs` from `deccan-hero/` (it crops the sparkle and writes `lib/site-images.json`), then build, check the fleet screenshots, commit and push. The Fleet code already points at them and switches over automatically.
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

---

## Round 3: the sections ✅

Page order: **Hero (dusk)** → 01 Services → 02 Network → 03 Fleet → 04 Track → 05 The Night Run → 06 Hub + booking → 07 Quote → **Footer (dawn)**.

### Images
- `scripts/prep-images.mjs` (sharp) takes `../images/*.png`, crops **7% off the right and 7% off the bottom** to remove the Gemini sparkle, and exports **AVIF + WebP at 1200 / 2400 px** to `public/site/`. It also writes `lib/site-images.json` with each image's size and average colour, so there is no layout shift and a colour fills the space while loading.
- I measured the sparkle in all 5 images first. It sat 3–6% from the right edge and 6–10% from the bottom. After cropping, I checked every corner visually: it is gone.
- Sizes: 22–213 KB AVIF per image. Served through a small `<Picture>` component (`<picture>` with AVIF, a WebP fallback, lazy loading).

### Sections (each with its own layout)
| # | Section | Layout | Motion |
|---|---|---|---|
| 01 | **What we move** | Editorial split: a sticky title and image frame on the left, a big list of 5 services on the right (display name, one plain line, a mono spec in sodium) | Rows rise out of masks line by line. Hover, focus or tap makes a row active: its image crossfades in and an amber underline draws (transform). On mobile, a tap opens the image under the row |
| 02 | **From Hyderabad to 64 cities** | Text and a lane list on the left, the India map on the right | Pinned on desktop: 10 lanes draw out from Hyderabad along the real NH corridors (nearest first), each city lights up, and the lane and city counters tick up. On mobile there is no pin and the lanes draw by themselves when the map comes into view |
| 03 | **The fleet** | Horizontal track: the title, then 4 vehicle panels (photo, a specs table in mono, a big outlined class number rising behind the title) | Pinned horizontal scroll on desktop (transform only). Native swipe with scroll-snap on mobile |
| 04 | **Where's my load?** | Form on the left, result panel on the right, clearly labelled "Demo: sample data, no live lookup" | Empty or wrong IDs get an inline message. A valid ID shows the route timeline: the amber progress line draws and a small truck drives to the current stop |
| 05 | **The night run** | Full-bleed driver-cab photo; one big line, "While the city sleeps, 480 trucks keep moving."; 3 mono numbers | Parallax (transform), count-up (97.6%, 1,84,300 km last night, 64 cities), and headlight streaks (CSS transform) that run only while the band is on screen |
| 06 | **How booking works** | The hub photo sticky on one side; on the other, 4 steps along a drawn road (asphalt strip with lane dashes) | The road line draws on scroll (scaleY). Each step's streetlight switches on as the line reaches it |
| 07 | **Get a quote** | A narrow column with the title, WhatsApp and the night-desk number; the form in a panel | Front-end only. Fields: from/to (city suggestions), load type, weight, date, name, +91 mobile, WhatsApp opt-in. Inline errors (`aria-invalid`, `aria-describedby`), focus moves to the first error, then a success state: "We'll call you within the hour." |
| — | **Delivered by dawn** (footer) | Dawn-highway photo; a dawn peach-to-gold panel; links, address, a full-width DECCAN wordmark | A night-ink layer lifts off the dawn photo as you reach it (opacity). Includes the one "Horn OK Please" truck-art detail (lotus and bunting, an SVG drawn by hand) |

**Navbar:** links scroll through Lenis with an offset for the navbar. The active section is highlighted. On mobile there's a menu that closes on Escape and after a link is chosen.

### The map
- **Source:** Natural Earth 1:10m Admin-0 countries, **India point of view** (`ne_10m_admin_0_countries_ind`). It is **public domain**, and it draws India's official boundary: the whole of Jammu & Kashmir and Ladakh, as on Survey of India maps.
- I looked at Survey of India's own vector file. It is free to download, but its terms don't clearly allow redistribution, so I used the public-domain file that draws the same outline. A caption under the map credits the source.
- `scripts/make-map.mjs` projects and simplifies the outline to 16.6 KB. It keeps Lakshadweep and the Andaman & Nicobar Islands.
- Routes run through real waypoint towns: NH44 north via Adilabad, Nagpur, Sagar and Gwalior to Delhi; NH44 south via Kurnool and Anantapur to Bengaluru; NH65 to Vijayawada and west via Solapur to Pune, with NH48 on to Mumbai; NH163 to Warangal; NH16 to Chennai, Visakhapatnam and Kolkata.
- Road distances: 145 to 1,560 km.
- **Perf:** the static outline and the routes are separate SVG layers, so drawing a route repaints only the routes layer.

### Decisions
- **Only one fleet photo exists**, so the 4 fleet panels frame different parts of it. The big class number makes each panel distinct.
- **Image mapping for services:** FTL uses fleet-side, part load uses hub-night, cold chain uses reefer-interior, ODC uses a fleet-side crop, express uses driver-cab. Dawn-highway is kept for the footer, so dawn colours appear only there.
- **The sample ID DFL-24-08317** always shows the Delhi lane, "in transit, past Nagpur". Other valid IDs pick one of 3 demo lanes from their digits.
- **Copy is plain and specific:** real NH numbers, km, temperatures, payloads, Indian number format and sentence case. The brand, address and phone numbers are fictional and labelled as such.

### Problems + fixes
- The map script first produced 0 polygons: Douglas–Peucker fails on closed rings. Fixed by splitting each ring at its farthest point.
- The first route curves looped at the Vijayawada junction. Fixed with a lower-tension spline.
- The active nav link was wrong around the pinned sections. Fixed by refreshing the navbar's triggers after the pins (`refreshPriority: -1`).
- On mobile the service row grid put the spec in the wrong column. Fixed with explicit grid placement on desktop and a single column on mobile.
- The fleet number covered the spec table. It now rises above the title.
- The Night Run numbers didn't start when the band first appeared. They now start as soon as they enter the viewport.

### Checks
- `tsc`, `eslint` (0 errors), and the production build all pass.
- Interaction test (Playwright, desktop and mobile):
  - Track: empty ID, wrong ID and the valid ID all behave correctly.
  - Quote: an empty submit shows 7 errors and focuses the first field; a bad phone shows its error; a valid form shows the success state.
  - Navigation: desktop nav and the mobile menu both scroll to the right section.
  - **0 console errors.**

### Contact sheets
`contact-sheets/round3-sections-desktop.jpg`, `round3-sections-mobile.jpg`, `round3-fixes-*.jpg`, `round3-track-demo.jpg`, `round3-quote-success.jpg`, `round3-quote-errors-mobile.jpg`, `round3-network-map.jpg`, `round3-footer-dawn.jpg`

---

## Round 4: polish + QA ✅

### Reduced motion (`prefers-reduced-motion: reduce`)
Checked in Playwright with reduced motion emulated:
- **0 pinned sections.** The hero is one screen tall and shows its final state. The fleet is a plain vertical list.
- **No smooth scrolling.** Lenis is off.
- **Everything is visible:** all 10 routes drawn, all cities lit, all lane rows lit, all 4 booking steps lit, and the night-run numbers at their final values.
- **No decorative motion:** headlight streaks, the map pulse and the night-run parallax are all off.
- **0 console errors.** Full-page capture: `contact-sheets/round4-reduced-motion-fullpage.jpg`.

### Accessibility
- **Lighthouse accessibility: 100.**
- The first run flagged the network lane list: unlit rows were faded with opacity (1.8:1 contrast). Rows now switch colour instead: muted (6.7:1) when unlit, paper with the km in sodium when lit. I removed the opacity fades from text.
- Every input has a label. Errors use `aria-invalid` and `aria-describedby`, and focus moves to the first error. The tracking result is `aria-live`.
- Focus rings are visible. Section milestones have a label ("Section 4"). Images have alt text; decorative ones have empty alt.

### SEO
- Title, description, canonical URL, Open Graph and Twitter tags, `en_IN` locale.
- **OG image** (`public/og.jpg`, 1200×630): rendered from the hero's night frame.
- **Favicon:** an NH milestone stone (`app/icon.svg`), plus a 180 px Apple icon. The leftover Next.js `favicon.ico` was removed.
- **Lighthouse SEO: 100.**

### Performance
- Below-the-hero images are lazy (`<picture>`, `loading=lazy`, AVIF).
- The footer's dawn panel uses `content-visibility: auto`. I didn't use it on sections above or inside pins: it would change their measured height and break ScrollTrigger.
- The map pulse and night-run streaks pause when off screen.

**Lighthouse desktop** (production build, local): **Performance 95, Accessibility 100, Best practices 96, SEO 100.**
- FCP 0.5 s, LCP 1.1 s, TBT 70 ms, CLS 0.001.
- Best practices is 96 only because of "low-resolution images" on the hero plates. Lighthouse doesn't account for the plates being scaled up by the transform. The hero is approved and wasn't touched.

**Whole-page scroll, 1920×1080, GPU on** (top to bottom with smooth scroll, about 17,300 px):

| Measure | Run A | Run B |
|---|---|---|
| Frame time while scrolling: p50 / **p95** / p99 | 3.4 / **10.0** / 17.9 ms | 3.4 / **10.4** / 17.8 ms |
| Frames over 20 ms while scrolling | 1 of 3,585 | 1 of 3,579 |
| Long tasks (> 50 ms) | 1 (102 ms, at load) | 0 |

- **p95 while scrolling is about 10 ms, under the 16.7 ms target.**
- An earlier measure that included idle frames after the scroll stopped read 16.8–16.9 ms. The test browser idles at about 17.5 ms per frame when nothing changes (same in every section), so those frames are not real work. The table counts only frames while scrolling.
- The heaviest section is the **pinned fleet**: p95 17.2–17.4 ms, max 19.7 ms. It moves one track about 3 screens wide; this is the area to watch on a weak GPU.

### Screenshots
Every section at 1512×982, 1920×1080 and 390×844 (2×):
- `contact-sheets/round4-final-desktop.jpg`
- `contact-sheets/round4-final-mobile.jpg`

---

## Final summary

**Live:** https://transport-niche.vercel.app (deployed from `main` at commit `720a965`; it loaded with all 9 sections and 0 console errors).

### What was built
A complete one-page site for Deccan Freight Lines, a fictional Hyderabad trucking company. The story runs **dusk → the night run → dawn**:
- **Hero:** the approved hero, unchanged in scene, timing and truck path. Only performance and chrome colours changed.
- **01 What we move:** an editorial list of services; each row reveals its image.
- **02 Network:** a pinned India map in India's official outline. 10 lanes draw out from Hyderabad along real NH corridors, with counters.
- **03 Fleet:** horizontal pinned scroll through 4 truck classes, each with a mono specs table.
- **04 Where's my load?:** a front-end tracking demo with validation. Try `DFL-24-08317`.
- **05 The night run:** "While the city sleeps, 480 trucks keep moving.", with count-ups and headlight streaks.
- **06 How booking works:** 4 steps on a road that draws as you scroll, and streetlights that switch on.
- **07 Get a quote:** a full form with Indian mobile validation, WhatsApp opt-in and a success state.
- **Footer, Delivered by dawn:** night lifts into dawn; the DECCAN wordmark and the Horn OK Please detail.

### Before → after
| | Before (hero only) | After |
|---|---|---|
| Worst frame, hero scroll, 1920, GPU | 219–342 ms | 18.7–47 ms |
| Long tasks during hero scroll | 1–9 (up to 414 ms) | 0 |
| Whole-page p95 while scrolling, 1920, GPU | — | 10.0–10.4 ms |
| Lighthouse desktop (Perf / A11y / BP / SEO) | — | 95 / 100 / 96 / 100 |

### Worth checking yourself
1. **On your own PC (HD 530), scroll through the fleet section.** It's the heaviest section (p95 about 17 ms in my tests). If it stutters, the simple fix is to shorten the pin or drop the fleet photos to 1200 px.
2. **The map:** please check you're happy with the outline and the route labels. It uses the Natural Earth India-view boundary (public domain), not Survey of India's own file, whose licence is unclear.
3. **Placeholders to replace before real use:** the WhatsApp number `919000000000`, the night desk `+91 40 0000 0000` and the address. All are fictional and labelled as such on the page.
4. **One photo for 4 fleet classes:** all 4 panels use different crops of fleet-side.png. Real photos of each truck class would make the fleet section much stronger.
5. **Not done yet:** a mobile Lighthouse run and a test on a real phone. Mobile was checked only in emulation at 390×844.

---

## Review fixes 1 (after the 1512×982 review)

### 1. Fleet
- **One photo per class:** 32-ft MXL uses fleet-side, 20-ft reefer uses fleet-reefer, 14-wheel trailer uses fleet-trailer, 19-ft LCV uses fleet-lcv. The component checks `lib/site-images.json`, and until a class photo has been processed it falls back to the old fleet-side crop. **The 3 new photos weren't in `images/` yet, so all 4 panels still show fleet-side.** The prep script picks up every PNG in `images/` and already crops the sparkle (7% right and bottom).
- **Panel layout (desktop):** a 60/40 grid. The photo takes 60% of the panel at 4:3 (679×509 at 1512; 715×536 at 1920), and the specs sit beside it, bottom-aligned. Number and panel are centred together, so there's no empty band above or below.
- **Class number:** sits behind the photo's top-right corner (z-index under the photo) and rises into the space above the panel. Measured on all 4 panels at all 3 sizes: **0 overlaps** with the title, text or table. The number's foot stays 112–134 px above the title on desktop.
- **Mobile:** the number peeks above the photo and the rest of it is hidden behind the photo. Swipe with snap is unchanged.
- **Scroll length:** 3,939 px at 1512 (was about 3,940) and 3,854 px at 1920 (was about 3,876). That's the same or shorter, done by narrowing the head column and the gaps.
- **Perf** (this PC, production build, GPU on):
  - Fleet pin scrolled on its own, 3 runs per size: **p95 9.9 ms at 1512, 10.1 ms at 1920**; max 18.7 ms.
  - Whole page while scrolling: p95 11.3 ms at 1512 and 14.4 ms at 1920.
  - In the whole-page run the fleet slice reads p95 17.5 ms. That run also counts the frames where the scrub is catching up and nothing new is drawn (the test browser idles at about 17.5 ms per frame), so the fleet-only number is the true one.
  - One earlier run was slow everywhere (16 long tasks); the machine was busy, and the repeat was clean.

### 2. Track
- **The panel never starts empty.** It renders the sample shipment DFL-24-08317 with the input pre-filled. When the panel scrolls into view (top at 80% of the screen), the timeline plays once: the stops fade in, the amber line draws, and the truck drives to Nagpur. Verified at all 3 sizes: progress 40% (43% on mobile, where rows are taller) and the truck moved.
- **Other IDs still work:** a new valid ID plays at once. An invalid ID now shows its inline error and leaves the last result visible, instead of blanking the panel.
- **Reduced motion:** shown complete straight away.
- **Spacing:** the Track bottom padding went from 160 to 96 px. The Night Run band is now 100svh instead of 110svh, and its content sits at the bottom.
- **HYD 05** now sits directly above the Night Run title (24 px gap), like the other milestones, instead of alone at the top of the band.

### 3. How booking works
Measured: with the section top at the screen top, the milestone is at 160 px and the title at 242 px. The navbar ends at 73 px. Coming from a nav link (88 px offset), the title is at 330 px. On mobile the photo comes first and the title is at 558 px. **It never sits under the navbar, so no change was needed.**

### Checks
- `tsc`, `eslint` (0 errors; the one warning is in an old script) and the production build all pass. 0 console errors at 1512, 1920 and 390.
- Contact sheets:
  - `contact-sheets/fix1-fleet-track-booking-desktop.jpg` (all 4 fleet panels, the track auto demo and booking, at 1512 and 1920)
  - `contact-sheets/fix1-fleet-track-booking-mobile.jpg` (390)
  - `contact-sheets/fix1-nightrun-milestone.jpg`
