"use client";

import Image from "next/image";
import { useRef } from "react";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";
import { DRIVE_FX, SWEEPS, placeRoad, startDriving } from "@/lib/drive";
import { BOOST_ORIGIN, ORIGIN, depthScale, frame } from "@/lib/approach";
import { cappedSizes } from "@/lib/sizes";
import { scrollToTarget } from "@/lib/scroll";
import BigWord from "./BigWord";
import { Cut, ImageSpace, RoadMarks, StreetlightSweep, TruckFog, Wheels } from "./DriveLayers";

/* ----------------------------------------------------------------------------
 * Layers (back -> front). Every image uses the same box, object-fit and
 * object-position, so they stay aligned at any viewport size.
 * ------------------------------------------------------------------------- */

const IMG = {
  sizes: cappedSizes(110),
  quality: 82,
  fill: true,
  draggable: false,
} as const;

function Plate({ day, night, alt = "" }: { day: string; night?: string; alt?: string }) {
  return (
    <>
      <Image {...IMG} src={day} alt={alt} className="scene-img scene-day" data-day data-scene preload fetchPriority="high" loading="eager" />
      {night && <Image {...IMG} src={night} alt="" className="scene-img scene-night" data-scene loading="eager" />}
    </>
  );
}

const STATS = [
  { value: 1200000, suffix: "+", label: "km covered" },
  { value: 480, suffix: "", label: "trucks" },
  { value: 64, suffix: "", label: "cities" },
];
const inr = new Intl.NumberFormat("en-IN");

/* Pointer parallax depth per layer, in px at the screen edge. The truck moves
   with the road it stands on, so its tyres never slide across the asphalt. */
const DEPTH = { sky: 5, skyline: 9, word: 14, road: 18, truck: 18 } as const;

export default function Hero() {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    (_, contextSafe) => {
      const q = gsap.utils.selector(root);
      const mm = gsap.matchMedia();
      const stage = q("[data-stage]")[0] as HTMLElement;
      const nav = document.querySelector<HTMLElement>("[data-intro-nav]");
      const statEls = q("[data-stat]") as HTMLElement[];
      const reducedMq = window.matchMedia("(prefers-reduced-motion: reduce)");

      /* ---------- Framing + truck depth ---------- */
      const layerBox = q(".scene-layer")[0] as HTMLElement;
      const drive = q(".truck-drive")[0] as HTMLElement;
      const fog = q(".truck-fog")[0] as HTMLElement;
      const boost = q(".glow-boost")[0] as HTMLElement;
      const approach = { u: reducedMq.matches ? 1 : 0 };
      let framing = frame({ left: 0, top: 0, lw: 1, lh: 1, vw: 1, vh: 1 }, false);
      const setDrive = {
        // quickSetter has no "scale" shorthand: set both axes.
        scaleX: gsap.quickSetter(drive, "scaleX"),
        scaleY: gsap.quickSetter(drive, "scaleY"),
        opacity: gsap.quickSetter(drive, "opacity"),
        fog: gsap.quickSetter(fog, "opacity"),
        boost: gsap.quickSetter(boost, "opacity"),
        boostX: gsap.quickSetter(boost, "scaleX"),
        boostY: gsap.quickSetter(boost, "scaleY"),
      };
      gsap.set(drive, { transformOrigin: ORIGIN });
      gsap.set(boost, { transformOrigin: BOOST_ORIGIN });

      // Depth -> scale (about the vanishing point), a little distance haze, and
      // headlights boosted while far so the eye finds the truck straight away.
      const applyDepth = () => {
        const k = depthScale(framing.kStart, approach.u);
        const far = Math.pow(1 - Math.min(1, k), 1.6); // ~1 far away, 0 arrived
        const lights = framing.kStart < 1 ? Math.pow(Math.max(0, (1 - k) / (1 - framing.kStart)), 1.4) : 0;
        setDrive.scaleX(k);
        setDrive.scaleY(k);
        setDrive.opacity(1 - 0.12 * far);
        setDrive.fog(0.3 * far);
        setDrive.boost(lights);
        setDrive.boostX(1 + 0.9 * lights);
        setDrive.boostY(1 + 0.9 * lights);
      };

      const fit = () => {
        framing = frame(
          {
            left: layerBox.offsetLeft,
            top: layerBox.offsetTop,
            lw: layerBox.offsetWidth,
            lh: layerBox.offsetHeight,
            vw: stage.offsetWidth,
            vh: stage.offsetHeight,
          },
          !reducedMq.matches,
        );
        stage.style.setProperty("--is-scale", framing.s.toFixed(5));
        stage.style.setProperty("--is-dx", `${framing.dx.toFixed(1)}px`);
        stage.style.setProperty("--is-dy", `${framing.dy.toFixed(1)}px`);
        stage.style.setProperty("--sky-dy", `${framing.skyDy.toFixed(1)}px`);
        stage.style.setProperty("--scene-position", `${(framing.p * 100).toFixed(2)}% 50%`);
        applyDepth();
      };
      fit();
      const ro = new ResizeObserver(fit);
      ro.observe(stage);

      const setStats = (p: number) =>
        statEls.forEach((el, i) => {
          el.textContent = inr.format(Math.round(STATS[i].value * p)) + STATS[i].suffix;
        });

      /* ---------- Scroll: the truck drives in, the word sinks, night falls ---------- */
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        fit(); // framing that shows the far road
        // Static camera, static road. One pinned (sticky), scrubbed timeline, 0..1.
        const tl = gsap.timeline({
          defaults: { ease: "none" },
          scrollTrigger: { trigger: root.current, start: "top top", end: "bottom bottom", scrub: 1 },
        });
        tl
          // 0-55%: from the far road to its mark, growing evenly (approach.ts), moving all the way.
          .fromTo(approach, { u: 0 }, { u: 1, duration: 0.55, ease: "none", onUpdate: applyDepth }, 0)
          // 35-62%: the word stays solid and sinks behind the road and the truck;
          // only the last bit, once it is nearly gone, fades.
          .fromTo(".l-word", { yPercent: 0 }, { yPercent: 64, duration: 0.27, ease: "power1.in" }, 0.35)
          .fromTo(".l-word", { opacity: 1 }, { opacity: 0, duration: 0.04, ease: "none" }, 0.58)
          // 42-55%: day UI out.
          .fromTo([".copy-day", ".stats", ".cta"], { autoAlpha: 1, y: 0 }, { autoAlpha: 0, y: -14, duration: 0.13 }, 0.42)
          // 55-90%: night falls from the top of the frame down; headlights to full.
          .fromTo(".l-sky .scene-night", { opacity: 0 }, { opacity: 1, duration: 0.2 }, 0.55)
          .fromTo(".l-skyline .scene-night", { opacity: 0 }, { opacity: 1, duration: 0.2 }, 0.6)
          .fromTo(".l-road .scene-night", { opacity: 0 }, { opacity: 1, duration: 0.2 }, 0.65)
          .fromTo(".l-truck .scene-night", { opacity: 0 }, { opacity: 1, duration: 0.2 }, 0.7)
          .fromTo(".vignette-night", { opacity: 0 }, { opacity: 1, duration: 0.35 }, 0.55)
          .fromTo(".glow-night", { opacity: 0.62 }, { opacity: 1, duration: 0.3 }, 0.58)
          // Once a night copy is opaque its day copy is invisible anyway: stop drawing it.
          .fromTo(".l-sky .scene-day", { visibility: "inherit" }, { visibility: "hidden", duration: 0.001 }, 0.75)
          .fromTo(".l-skyline .scene-day", { visibility: "inherit" }, { visibility: "hidden", duration: 0.001 }, 0.8)
          .fromTo(".l-road .scene-day", { visibility: "inherit" }, { visibility: "hidden", duration: 0.001 }, 0.85)
          // 72-90%: night copy in, and the button comes back with it.
          .fromTo(".copy-night", { autoAlpha: 0, y: 18 }, { autoAlpha: 1, y: 0, duration: 0.18 }, 0.72)
          .fromTo(".cta", { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 0.18, immediateRender: false }, 0.72)
          // 90-100%: hold the full night frame while still pinned.
          .to({}, { duration: 0.1 }, 0.9);
        if (DRIVE_FX) {
          tl.fromTo(".road-marks", { "--dash": "rgb(178 170 162)" }, { "--dash": "rgb(150 146 148)", duration: 0.2 }, 0.65)
            .fromTo(".wheel-day", { visibility: "inherit" }, { visibility: "hidden", duration: 0.001 }, 0.9);
        }
        if (SWEEPS) tl.fromTo(".sweep-strength", { opacity: 0.45 }, { opacity: 1, duration: 0.35 }, 0.55);
        return () => {
          approach.u = 1; // reduced motion: the arrived, evening frame
          fit();
        };
      });

      /* ---------- Idle life: suspension and dust (plus the old illusion if DRIVE_FX) ---------- */
      mm.add(
        {
          motion: "(prefers-reduced-motion: no-preference)",
          wide: "(min-width: 768px)",
        },
        (ctx) => {
          const { motion, wide } = ctx.conditions as { motion: boolean; wide: boolean };
          if (!motion) {
            if (DRIVE_FX) placeRoad(stage); // static scene: dashes where they were painted
            return;
          }
          const life = startDriving(stage, {
            road: DRIVE_FX,
            spin: DRIVE_FX,
            haze: wide, // mobile: lighter
            sweeps: SWEEPS && wide,
          });
          // Idle every loop while the hero is off-screen.
          const st = ScrollTrigger.create({
            trigger: root.current,
            start: "top bottom",
            end: "bottom top",
            onToggle: (self) => (self.isActive ? life.resume() : life.pause()),
          });
          return () => {
            st.kill();
            life.kill();
          };
        },
      );

      /* ---------- Page load: one orchestrated sequence ---------- */
      const reduced = reducedMq.matches;
      const intro = gsap.timeline({ paused: true, defaults: { ease: "power3.out" } });

      if (reduced) {
        intro
          .to([stage, nav], { autoAlpha: 1, duration: 0.4 })
          .add(() => setStats(1));
      } else {
        gsap.set(".glow", { opacity: 0 });
        setStats(0);
        const counter = { p: 0 };
        intro
          .set(stage, { autoAlpha: 1 })
          .fromTo(".l-sky .scene-inner", { autoAlpha: 0, scale: 1.06 }, { autoAlpha: 1, scale: 1, duration: 2.2, ease: "power2.out" }, 0)
          .fromTo(".l-skyline .scene-inner", { autoAlpha: 0, yPercent: 3 }, { autoAlpha: 1, yPercent: 0, duration: 1.6 }, 0.2)
          // Road lands first (opaque), so the word can rise out from behind it.
          .fromTo(".l-road .scene-inner", { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.7, ease: "power1.out" }, 0.3)
          .fromTo(".l-road .scene-inner", { yPercent: 2.5 }, { yPercent: 0, duration: 1.6 }, 0.3)
          .set(".l-word .scene-inner", { autoAlpha: 0, yPercent: 58 }, 0)
          .set(".l-word .scene-inner", { autoAlpha: 1 }, 0.85)
          .to(".l-word .scene-inner", { yPercent: 0, duration: 1.8, ease: "expo.out" }, 0.85)
          // The far truck fades in at the horizon (no roll-in: scrolling does the driving)...
          .fromTo(".l-truck .scene-inner", { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.8, ease: "power1.out" }, 1.45)
          // ...and its headlights flicker on twice, then hold.
          .to(
            ".glow",
            {
              keyframes: { opacity: [0, 0.85, 0.08, 0.9, 0.12, 1], easeEach: "none" },
              duration: 0.85,
              ease: "none",
            },
            1.9,
          )
          .fromTo(nav, { autoAlpha: 0, y: -18 }, { autoAlpha: 1, y: 0, duration: 1.1 }, 1.9)
          .fromTo(".line-mask > span", { yPercent: 125 }, { yPercent: 0, duration: 1.1, stagger: 0.09, ease: "expo.out" }, 2.05)
          .fromTo(".intro-fade", { autoAlpha: 0, y: 12 }, { autoAlpha: 1, y: 0, duration: 0.9, stagger: 0.08 }, 2.35)
          .fromTo(".stat", { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: 0.8, stagger: 0.08 }, 2.35)
          .to(counter, { p: 1, duration: 1.8, ease: "power2.out", onUpdate: () => setStats(counter.p) }, 2.4);
      }

      // Start once every scene plate (day AND night) is loaded and decoded, and the
      // display font is in (max 2.5s wait). Decoding the night copies now means
      // the evening -> night crossfade never stalls on a first-time decode.
      const imgs = q("img[data-scene]") as HTMLImageElement[];
      const decoded = (img: HTMLImageElement) =>
        (img.complete ? Promise.resolve() : new Promise((r) => img.addEventListener("load", r, { once: true })))
          .then(() => img.decode())
          .catch(() => {});
      const ready = Promise.all([document.fonts.ready, ...imgs.map(decoded)]);
      // After the intro, layers that no longer move (no pointer parallax on touch
      // screens) give up their will-change, so the GPU composites fewer layers.
      intro.eventCallback("onComplete", () => {
        if (window.matchMedia("(pointer: fine)").matches && !reduced) return;
        q(".l-sky .scene-inner, .l-skyline .scene-inner, .l-road .scene-inner").forEach((el) => {
          (el as HTMLElement).style.willChange = "auto";
        });
      });
      let started = false;
      const start = contextSafe!(() => {
        if (started) return;
        started = true;
        intro.play();
      });
      ready.then(start);
      const fallback = window.setTimeout(start, 2500);

      /* ---------- Pointer parallax (fine pointers only, after the intro) ---------- */
      mm.add("(pointer: fine) and (prefers-reduced-motion: no-preference)", () => {
        const movers = (Object.keys(DEPTH) as (keyof typeof DEPTH)[]).map((k) => {
          const el = q(`.l-${k} .scene-inner`)[0];
          return {
            d: DEPTH[k],
            x: gsap.quickTo(el, "x", { duration: 1.1, ease: "power3" }),
            y: gsap.quickTo(el, "y", { duration: 1.1, ease: "power3" }),
          };
        });
        // Paused while the page scrolls (and while the hero is off-screen): the
        // scroll story already moves the scene, and two writers per frame on the
        // same big layers cost frames on weak GPUs.
        let lastScroll = 0;
        const onScroll = () => (lastScroll = performance.now());
        window.addEventListener("scroll", onScroll, { passive: true });
        const onMove = (e: PointerEvent) => {
          if (intro.isActive() || intro.progress() < 1) return;
          if (performance.now() - lastScroll < 180) return;
          if (window.scrollY > (root.current?.offsetHeight ?? 0)) return;
          const nx = (e.clientX / window.innerWidth) * 2 - 1;
          const ny = (e.clientY / window.innerHeight) * 2 - 1;
          movers.forEach((m) => {
            m.x(-nx * m.d);
            m.y(-ny * m.d * 0.5);
          });
        };
        window.addEventListener("pointermove", onMove, { passive: true });
        return () => {
          window.removeEventListener("pointermove", onMove);
          window.removeEventListener("scroll", onScroll);
        };
      });

      return () => {
        window.clearTimeout(fallback);
        ro.disconnect();
      };
    },
    { scope: root },
  );

  return (
    <section ref={root} id="top" aria-label="Deccan Freight Lines" className="hero-pin relative h-[300svh]">
      <div
        data-stage
        className="invisible sticky top-0 h-svh w-full overflow-hidden bg-ink [contain:strict]"
      >
        {/* 1. Sky */}
        <div className="scene-layer l-sky">
          <div className="scene-inner">
            <Plate day="/hero/01-sky.jpg" night="/hero/01-sky-night.jpg" alt="Evening sky over Hyderabad" />
          </div>
        </div>

        {/* 2. Skyline (transparent plates are cropped to their content and placed in plate space) */}
        <div className="scene-layer l-skyline">
          <div className="scene-inner">
            <ImageSpace>
              <Cut k="02-skyline" className="scene-day" day />
              <Cut k="02-skyline-night" className="scene-night" />
            </ImageSpace>
          </div>
        </div>

        {/* 3. The word, between the city and the road */}
        <div className="l-word pointer-events-none absolute inset-0 will-change-transform">
          <div className="scene-inner absolute inset-0">
            <BigWord className="absolute top-[12%] md:top-[8.5%] h-[62%] left-[var(--gutter)] right-[var(--gutter)]" />
          </div>
        </div>

        {/* 4. Road */}
        <div className="scene-layer l-road">
          <div className="scene-inner">
            {DRIVE_FX ? (
              <>
                {/* Lane dashes and studs painted out of these plates and drawn moving on top. */}
                <ImageSpace>
                  <Cut k="03-road-clean" className="scene-day" day />
                  <Cut k="03-road-night-clean" className="scene-night" />
                </ImageSpace>
                <RoadMarks />
              </>
            ) : (
              <ImageSpace>
                <Cut k="03-road" className="scene-day" day />
                <Cut k="03-road-night" className="scene-night" />
                {/* Portrait framing shows below the photo: continue the road into the page. */}
                <div className="road-floor scene-day" />
                <div className="road-floor road-floor-night scene-night" />
              </ImageSpace>
            )}
          </div>
        </div>

        {/* 5. Truck group: body, glow and haze share one wrapper, scaled about the
            vanishing point as the truck drives toward the camera (lib/approach.ts). */}
        <div className="scene-layer l-truck">
          <div className="scene-inner">
            <ImageSpace>
              <div className="truck-drive">
                {/* Body: suspension bounce. */}
                <div className="truck-body">
                  <Cut k="04-truck" className="scene-day" alt="A container truck with its headlights on" day />
                  <Cut k="04-truck-night" className="scene-night" />
                  <TruckFog />
                  <Cut k="05-glow-lights" className="glow-night" imgClassName="glow" style={{ opacity: 0.62 }} />
                  {/* Extra headlight bloom while the truck is far away (driven by depth). */}
                  <Cut k="05-glow-lights" className="glow-boost" imgClassName="glow" />
                  {SWEEPS && <StreetlightSweep />}
                </div>
                {DRIVE_FX && (
                  <div className="truck-wheels">
                    <Wheels />
                  </div>
                )}
                {/* Dust and headlight haze, drifting back from the truck. */}
                <div className="glow-night absolute inset-0 opacity-[0.62]">
                  <div className="truck-haze">
                    <Cut k="05-glow-haze" />
                  </div>
                </div>
              </div>
            </ImageSpace>
          </div>
        </div>

        {/* 6. Atmosphere */}
        <div className="vignette" />
        <div className="vignette vignette-night" />
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
          <div className="grain" />
        </div>

        {/* UI */}
        {/* Portrait: the copy sits under the truck; a scrim keeps it readable over the headlight pool. */}
        <div className="ui-scrim" aria-hidden="true" />
        <div className="absolute inset-x-[var(--gutter)] bottom-7 flex flex-col gap-5 md:bottom-11 md:flex-row md:items-end md:justify-between md:gap-8">
          <div className="grid max-w-[560px]">
            <div className="copy-day col-start-1 row-start-1 self-end">
              <h1 className="text-[clamp(30px,3.3vw,52px)] font-bold leading-[1.02] tracking-[-0.025em] text-balance">
                <span className="line-mask"><span>Moving India&rsquo;s cargo&thinsp;&mdash;</span></span>
                <span className="line-mask"><span>on time, every time.</span></span>
              </h1>
            </div>
            <div className="copy-night invisible col-start-1 row-start-1 self-end">
              <p className="text-[clamp(30px,3.3vw,52px)] font-bold leading-[1.02] tracking-[-0.025em]">
                Day ends.
                <br />
                Delivery doesn&rsquo;t.
              </p>
              <p className="mt-3 text-[16px] leading-[1.5] text-muted">
                24/7 trucking across 64 cities, from Hyderabad.
              </p>
            </div>
            <div className="intro-fade col-start-1 row-start-2 mt-4 md:mt-7">
              <a
                href="#quote"
                onClick={(e) => {
                  e.preventDefault();
                  scrollToTarget("#quote");
                }}
                className="cta btn-amber group inline-flex h-12 items-center gap-2 rounded-full px-6 text-[15px] font-bold"
              >
                Get a quote
                <span aria-hidden="true" className="transition-transform duration-200 group-hover:translate-x-1">
                  &rarr;
                </span>
              </a>
            </div>
          </div>

          <dl className="stats flex gap-0 text-left md:text-right">
            {STATS.map((s, i) => (
              <div
                key={s.label}
                className={`stat flex flex-col-reverse px-5 first:pl-0 last:pr-0 md:px-7 ${i > 0 ? "border-l border-paper/15" : ""}`}
              >
                <dt className="mt-1.5 text-[13px] text-muted">{s.label}</dt>
                <dd data-stat className="font-mono text-[clamp(20px,1.8vw,28px)] font-medium tracking-[-0.03em] tabular-nums">
                  {inr.format(s.value) + s.suffix}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}
