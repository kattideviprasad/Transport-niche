"use client";

import { useRef, useState } from "react";
import { gsap, useGSAP } from "@/lib/gsap";
import Milestone from "../Milestone";
import Picture, { type SiteImage } from "../Picture";

const SERVICES: { name: string; line: string; spec: string; img: SiteImage; alt: string; pos?: string }[] = [
  {
    name: "Full truckload",
    line: "The whole truck is yours. Sealed at your dock, opened only at the consignee's.",
    spec: "up to 25,000 kg",
    img: "fleet-side",
    alt: "A Deccan Freight container truck parked side-on at night",
  },
  {
    name: "Part load",
    line: "Share a truck on our fixed nightly lanes and pay only for the pallets you send.",
    spec: "from 1 pallet / 300 kg",
    img: "hub-night",
    alt: "Trucks backed into loading bays at the Medchal hub at night",
  },
  {
    name: "Cold chain",
    line: "Vaccines, dairy and frozen food at 2–8 °C or −18 °C, with a temperature log for every hour.",
    spec: "2–8 °C / −18 °C",
    img: "reefer-interior",
    alt: "Inside a refrigerated trailer, cartons stacked on pallets",
  },
  {
    name: "Over-dimensional cargo",
    line: "Transformers, boilers and turbine parts on hydraulic axles, with route surveys and police permits arranged.",
    spec: "up to 1,20,000 kg",
    img: "fleet-side",
    alt: "The side of a heavy truck at night",
    pos: "18% 60%",
  },
  {
    name: "Express lanes",
    line: "Hyderabad to Bengaluru in 14 hours: two drivers, one truck, no overnight halt.",
    spec: "HYD → BLR 14 h",
    img: "driver-cab",
    alt: "A driver's hands on the wheel at night, highway lights ahead",
  },
];

export default function Services() {
  const root = useRef<HTMLElement>(null);
  const [active, setActive] = useState(0);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        // Each row rises out of its own mask, line by line, once.
        gsap.from(".svc-rise", {
          yPercent: 105,
          duration: 1,
          ease: "expo.out",
          stagger: 0.07,
          scrollTrigger: { trigger: ".svc-list", start: "top 78%", once: true },
        });
      });
    },
    { scope: root },
  );

  return (
    <section ref={root} id="services" aria-labelledby="services-title" className="relative px-[var(--gutter)] py-28 md:py-40">
      <div className="mx-auto grid max-w-[1400px] gap-12 md:grid-cols-12 md:gap-10">
        {/* Left: title + the image of whichever row is active (sticky on desktop). */}
        <div className="md:col-span-5">
          <div className="md:sticky md:top-28">
            <Milestone n="01" />
            <h2 id="services-title" className="mt-6 font-display text-[clamp(64px,9vw,132px)] leading-[0.86] uppercase">
              What we move
            </h2>
            <p className="mt-6 max-w-[40ch] text-[17px] leading-[1.6] text-muted">
              Five ways to book a truck out of Hyderabad. Pick one below to see it.
            </p>
            <div className="svc-frame relative mt-10 hidden aspect-[4/3] overflow-hidden rounded-[6px] md:block">
              {SERVICES.map((s, i) => (
                <Picture
                  key={s.name}
                  name={s.img}
                  alt={i === active ? s.alt : ""}
                  sizes="(min-width: 768px) 38vw, 100vw"
                  className={`svc-img ${i === active ? "is-on" : ""}`}
                  imgClassName="h-full w-full object-cover"
                  style={s.pos ? ({ "--pos": s.pos } as React.CSSProperties) : undefined}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Right: the list. */}
        <ul className="svc-list md:col-span-7 md:pt-2">
          {SERVICES.map((s, i) => (
            <li key={s.name} className="svc-row">
              <button
                type="button"
                aria-expanded={i === active}
                onClick={() => setActive(i)}
                onMouseEnter={() => setActive(i)}
                onFocus={() => setActive(i)}
                className="group grid w-full grid-cols-1 items-end gap-x-6 gap-y-3 py-7 text-left md:grid-cols-[1fr_auto] md:py-8"
              >
                <span className="block overflow-hidden md:col-start-1 md:row-start-1">
                  <span
                    className={`svc-rise block font-display text-[clamp(44px,5.6vw,88px)] leading-[0.92] uppercase transition-colors duration-300 ${i === active ? "text-paper" : "text-paper/55"}`}
                  >
                    {s.name}
                  </span>
                </span>
                <span className="block overflow-hidden md:col-start-2 md:row-span-2 md:row-start-1 md:self-end">
                  <span className="svc-rise block font-mono text-[14px] text-sodium md:text-right">{s.spec}</span>
                </span>
                <span className="block overflow-hidden md:col-start-1 md:row-start-2">
                  <span className="svc-rise block max-w-[52ch] text-[16px] leading-[1.55] text-muted">{s.line}</span>
                </span>
              </button>
              <span className={`svc-underline ${i === active ? "is-on" : ""}`} aria-hidden="true" />
              {/* Mobile: the image opens under the tapped row. */}
              {i === active && (
                <Picture
                  name={s.img}
                  alt={s.alt}
                  sizes="100vw"
                  className="mb-6 block aspect-[16/10] overflow-hidden rounded-[6px] md:hidden"
                  imgClassName="h-full w-full object-cover"
                  style={s.pos ? ({ "--pos": s.pos } as React.CSSProperties) : undefined}
                />
              )}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
