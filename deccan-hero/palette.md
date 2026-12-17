# Deccan Freight Lines: the night-run palette

The site tells one journey: **dusk** (the hero) → **the night run** (every middle section) → **delivered by dawn** (the footer).

Every colour below was sampled from the images (median and median-cut clusters, `sharp`/PIL). The only exceptions are the two milestone colours, which come from the real object: India's national-highway milestone stones, with a white body and a yellow cap. Nothing was invented.

| Token | Hex | Sampled from | Used for |
|---|---|---|---|
| `--night` (ink) | `#0F1925` | top 30% of `01-sky-night.jpg` (darkest cluster) | page background, text on light |
| `--night-2` | `#17212F` | same sky, mid cluster | raised surfaces (inputs, the map panel) |
| `--night-line` | `#263142` | sky near the skyline glow | hairlines, borders |
| `--sodium` | `#F0A315` | highway lamps in `driver-cab.png` (warm pixels, median) | **the** accent: CTAs, route lines, key numbers. Use sparingly |
| `--lamp` | `#ECB97C` | lit windows in `02-skyline-night.png` | soft glows around sodium |
| `--hub-light` | `#DBA166` | yard floodlights in `hub-night.png` | warm image tints |
| `--dusk-mauve` | `#7E7881` | horizon band of `01-sky.jpg` | subtle gradients at the hero edge, never for text (contrast 4.1) |
| `--dusk-peach` | `#B69887` | horizon band of `01-sky.jpg` | subtle gradients at the hero edge |
| `--stone` | `#EDEAE4` | NH milestone body (real object) | section markers only |
| `--stone-cap` | `#F5CB2E` | NH milestone cap (real object) | section markers only |
| `--dawn-peach` | `#DABDAA` | sky in `dawn-highway.png` | footer only |
| `--dawn-gold` | `#E8AB78` | sunlit road in `dawn-highway.png` | footer only |
| `--paper` (text) | `#F1EAE0` | lightest dawn cloud, pulled warm | body text on night |
| `--muted` | `#A89E94` | warm greys of the night horizon (`#685A56`, `#5E5354`), lifted for contrast | secondary text |

## Contrast (WCAG)
- Text `#F1EAE0` on night `#0F1925` is **14.8:1**. Muted `#A89E94` on night is **6.7:1**.
- Sodium on night is **8.4:1**, and night text on a sodium button is **8.4:1**.
- Night ink on dawn peach is **10.0:1**, and on dawn gold **8.9:1**.

## Type
- **League Gothic** (`--font-display`): tall, condensed. Only for big words: TRANSPORT, section titles, service names, the DECCAN wordmark.
- **Satoshi** (`--font-sans`): all UI and body copy.
- **IBM Plex Mono** (`--font-mono`): **only** for data: tracking IDs, specs, kilometres, times, counts.

## Motifs
- **Milestone stones** (`<Milestone code="HYD" n="01" />`): a rounded-top stone with a yellow cap, like the NH stones on Indian highways. Each section is "a kilometre from Hyderabad".
- **Route lines**: sodium strokes with a soft, wider, low-opacity under-stroke, like headlights on a dark map. No blur filters.
- **Horn OK Please**: one small hand-painted truck-art detail, with a lotus and border, in the footer only.

## Rules
- Sodium is the only accent. No gradients purely for decoration, no glass cards, no neon.
- Dawn colours appear only in the footer.
- Sentence case. Indian number format (`12,00,000`).
