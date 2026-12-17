"use client";

import { useRef } from "react";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";
import MAP from "@/lib/india-map.json";
import Milestone from "../Milestone";

const inr = new Intl.NumberFormat("en-IN");
const CITIES = 64;
// Label side per city, so neighbours (Pune / Mumbai) don't collide.
const SIDE: Record<string, "l" | "r" | "b" | "t"> = { Mumbai: "l", Pune: "b", Bengaluru: "l", Warangal: "t", Vijayawada: "b" };
const pct = (v: number, of: number) => `${((v / of) * 100).toFixed(3)}%`;

export default function Network() {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const q = gsap.utils.selector(root);
      const lanesEl = q("[data-lanes]")[0] as HTMLElement;
      const citiesEl = q("[data-cities]")[0] as HTMLElement;
      const N = MAP.routes.length;
      const rows = q("[data-row]") as HTMLElement[];
      let shown = -1;
      const setCount = (p: number) => {
        const lanes = Math.min(N, Math.floor(p * N + 0.001));
        if (lanes === shown) return;
        shown = lanes;
        lanesEl.textContent = String(lanes).padStart(2, "0");
        citiesEl.textContent = inr.format(Math.round((lanes / N) * CITIES));
      };

      // Each lane draws in turn (nearest first) and its city lights up. Lane i
      // finishes at time i + 1, so the counter is simply floor(time).
      const build = (tl: gsap.core.Timeline) => {
        MAP.routes.forEach((_, i) => {
          tl.fromTo(q(`[data-route="${i}"]`), { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 1, ease: "none" }, i)
            .fromTo(q(`[data-city="${i}"]`), { autoAlpha: 0, scale: 0.6 }, { autoAlpha: 1, scale: 1, duration: 0.3, ease: "back.out(2)" }, i + 0.85);
        });
        // Rows switch colour as their city lights up (both states pass 4.5:1; no faded text).
        tl.eventCallback("onUpdate", () => {
          const t = tl.time();
          setCount(Math.min(1, t / N));
          rows.forEach((r, i) => r.classList.toggle("is-lit", t >= i + 0.85));
        });
        return tl;
      };

      ScrollTrigger.create({
        trigger: root.current,
        start: "top bottom",
        end: "bottom top",
        toggleClass: { targets: root.current!, className: "is-live" },
      });

      const mm = gsap.matchMedia();
      // Desktop: pinned, drawn by the scroll; the finished map holds a moment before unpinning.
      mm.add("(min-width: 1024px) and (prefers-reduced-motion: no-preference)", () => {
        const tl = gsap.timeline({
          scrollTrigger: { trigger: q(".net-pin")[0], start: "top top", end: "+=170%", scrub: 0.6, pin: true, anticipatePin: 1 },
        });
        build(tl).to({}, { duration: 1.2 });
      });
      // Mobile / tablet: no pin; the lanes draw by themselves once the map is in view.
      mm.add("(max-width: 1023px) and (prefers-reduced-motion: no-preference)", () => {
        const tl = build(gsap.timeline({ paused: true })).timeScale(2.6);
        ScrollTrigger.create({ trigger: q(".net-map")[0], start: "top 70%", once: true, onEnter: () => tl.play() });
      });
      // Reduced motion: everything drawn.
      mm.add("(prefers-reduced-motion: reduce)", () => {
        gsap.set(q("[data-route]"), { strokeDashoffset: 0 });
        gsap.set(q("[data-city]"), { autoAlpha: 1 });
        rows.forEach((r) => r.classList.add("is-lit"));
        setCount(1);
      });
    },
    { scope: root },
  );

  const [ox, oy] = MAP.origin;
  return (
    <section ref={root} id="network" aria-labelledby="network-title" className="relative">
      <div className="net-pin flex min-h-svh items-center px-[var(--gutter)] py-24 lg:py-0">
        <div className="mx-auto grid w-full max-w-[1400px] items-center gap-12 lg:grid-cols-12 lg:gap-10">
          <div className="lg:col-span-4">
            <Milestone n="02" />
            <h2 id="network-title" className="mt-6 font-display text-[clamp(56px,6.4vw,104px)] leading-[0.88] uppercase">
              From Hyderabad to 64 cities
            </h2>
            <p className="mt-6 max-w-[42ch] text-[17px] leading-[1.6] text-muted">
              Every night, trucks leave our Medchal hub on ten fixed lanes. From those lanes we reach 64 cities, most of
              them by the next evening.
            </p>

            <dl className="mt-8 flex gap-10">
              <div>
                <dt className="text-[13px] text-muted">Fixed lanes</dt>
                <dd data-lanes className="mt-1 font-mono text-[40px] leading-none text-sodium tabular-nums">
                  10
                </dd>
              </div>
              <div>
                <dt className="text-[13px] text-muted">Cities served</dt>
                <dd data-cities className="mt-1 font-mono text-[40px] leading-none text-sodium tabular-nums">
                  64
                </dd>
              </div>
            </dl>

            <ol className="mt-8 grid max-w-[420px] grid-cols-2 gap-x-8 border-t border-line pt-5 font-mono text-[13px]">
              {MAP.routes.map((r, i) => (
                <li key={r.city} data-row={i} className="net-row flex justify-between py-1">
                  <span>{r.city}</span>
                  <span className="text-muted">{inr.format(r.km)} km</span>
                </li>
              ))}
            </ol>
          </div>

          <figure className="lg:col-span-8">
            <div
              className="net-map relative mx-auto w-full max-w-[min(100%,calc((100svh-120px)*0.89))]"
              style={{ aspectRatio: `${MAP.w} / ${MAP.h}` }}
            >
              {/* Static outline: never repainted. */}
              <svg viewBox={`0 0 ${MAP.w} ${MAP.h}`} className="absolute inset-0 h-full w-full" aria-hidden="true">
                <path d={MAP.outline} fill="var(--night-2)" stroke="#34405280" strokeWidth="1" />
              </svg>
              {/* Routes on their own layer, so drawing them repaints only this SVG. */}
              <svg viewBox={`0 0 ${MAP.w} ${MAP.h}`} className="net-routes absolute inset-0 h-full w-full" aria-hidden="true">
                {MAP.routes.map((r, i) => (
                  <g key={r.city} data-route={i} style={{ strokeDasharray: 1, strokeDashoffset: 1 }}>
                    <path d={r.d} pathLength={1} fill="none" stroke="var(--sodium)" strokeOpacity="0.16" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
                    <path d={r.d} pathLength={1} fill="none" stroke="var(--sodium)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
                  </g>
                ))}
              </svg>
              {/* HTML overlay: crisp labels, transform/opacity only. */}
              <span className="net-origin" style={{ left: pct(ox, MAP.w), top: pct(oy, MAP.h) }} aria-hidden="true">
                <span className="net-origin-ring" />
              </span>
              <span className="net-label is-origin" style={{ left: pct(ox, MAP.w), top: pct(oy, MAP.h) }}>
                Hyderabad
              </span>
              {MAP.routes.map((r, i) => (
                <span
                  key={r.city}
                  data-city={i}
                  className={`net-city side-${SIDE[r.city] ?? "r"}`}
                  style={{ left: pct(r.end[0], MAP.w), top: pct(r.end[1], MAP.h) }}
                >
                  <span className="net-dot" aria-hidden="true" />
                  <span className="net-label">
                    {r.city} <span className="text-muted">{inr.format(r.km)} km</span>
                  </span>
                </span>
              ))}
            </div>
            <figcaption className="mt-4 text-center text-[12px] text-muted">
              Lanes follow NH44, NH65, NH163, NH16 and NH48. Distances by road from Hyderabad. Map: India&rsquo;s
              official boundary (Natural Earth, India view, public domain).
            </figcaption>
          </figure>
        </div>
      </div>
    </section>
  );
}
