"use client";

import { useRef } from "react";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";
import Milestone from "../Milestone";
import Picture from "../Picture";

const inr = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 1 });
const NUMBERS = [
  { value: 97.6, decimals: 1, suffix: "%", label: "delivered on time this year" },
  { value: 184300, decimals: 0, suffix: "", label: "km driven last night" },
  { value: 64, decimals: 0, suffix: "", label: "cities reached by morning" },
];

export default function NightRun() {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const q = gsap.utils.selector(root);
      const els = q("[data-count]") as HTMLElement[];
      const show = (p: number) =>
        els.forEach((el, i) => {
          const n = NUMBERS[i];
          el.textContent = inr.format(Number((n.value * p).toFixed(n.decimals))) + n.suffix;
        });

      // Headlight streaks only run while the band is on screen.
      ScrollTrigger.create({
        trigger: root.current,
        start: "top bottom",
        end: "bottom top",
        toggleClass: { targets: root.current!, className: "is-live" },
      });

      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        // Parallax: the photo drifts slower than the page (transform only).
        gsap.fromTo(
          ".nr-photo",
          { yPercent: -9 },
          { yPercent: 9, ease: "none", scrollTrigger: { trigger: root.current, start: "top bottom", end: "bottom top", scrub: true } },
        );
        const c = { p: 0 };
        show(0);
        gsap.to(c, {
          p: 1,
          duration: 2,
          ease: "power2.out",
          onUpdate: () => show(c.p),
          scrollTrigger: { trigger: q(".nr-numbers")[0], start: "top bottom-=60", once: true },
        });
      });
      mm.add("(prefers-reduced-motion: reduce)", () => show(1));
    },
    { scope: root },
  );

  return (
    <section ref={root} id="night-run" aria-labelledby="nr-title" className="nr relative isolate overflow-hidden">
      <div className="nr-photo-wrap absolute inset-0 -z-10" aria-hidden="true">
        <Picture
          name="driver-cab"
          alt=""
          sizes="100vw"
          className="nr-photo absolute inset-x-0 -top-[10%] block h-[120%]"
          imgClassName="h-full w-full object-cover"
        />
        <div className="nr-shade absolute inset-0" />
        {/* Passing headlights: thin warm streaks sliding across (transform + opacity). */}
        <div className="nr-streaks absolute inset-x-0 bottom-[14%] h-[30%]">
          {Array.from({ length: 5 }, (_, i) => (
            <span key={i} className="nr-streak" style={{ "--i": i } as React.CSSProperties} />
          ))}
        </div>
      </div>

      <div className="flex min-h-[100svh] flex-col justify-end px-[var(--gutter)] pb-14 pt-28 md:pb-20 md:pt-36">
        <div>
          <Milestone n="05" />
          <h2 id="nr-title" className="mt-6 max-w-[16ch] font-display text-[clamp(60px,9vw,150px)] leading-[0.86] uppercase">
            While the city sleeps, 480 trucks keep moving.
          </h2>
          <dl className="nr-numbers mt-12 grid max-w-[980px] grid-cols-1 gap-8 border-t border-paper/20 pt-8 sm:grid-cols-3">
            {NUMBERS.map((n) => (
              <div key={n.label}>
                <dd data-count className="font-mono text-[clamp(34px,3.4vw,52px)] leading-none text-sodium tabular-nums">
                  {inr.format(n.value)}
                  {n.suffix}
                </dd>
                <dt className="mt-3 text-[15px] text-paper/80">{n.label}</dt>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}
