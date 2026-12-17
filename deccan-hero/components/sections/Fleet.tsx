"use client";

import { useRef } from "react";
import { gsap, useGSAP } from "@/lib/gsap";
import Milestone from "../Milestone";
import Picture from "../Picture";

/*
 * Four vehicle classes. Only one fleet photograph exists (fleet-side.png), so
 * each panel frames a different part of it rather than repeating the same shot.
 */
const CLASSES = [
  {
    big: "32",
    name: "32-ft MXL container",
    use: "Our long-haul workhorse: electronics, FMCG and auto parts on the Delhi and Kolkata lanes.",
    specs: [
      ["Payload", "15,000 kg"],
      ["Length", "32 ft / 9.75 m"],
      ["GPS", "Live, 30 s ping"],
      ["Temperature", "Ambient"],
      ["In fleet", "210"],
    ],
    pos: "50% 55%",
  },
  {
    big: "20",
    name: "20-ft reefer",
    use: "Vaccines, dairy and frozen food. The temperature is logged every minute and sent with the e-POD.",
    specs: [
      ["Payload", "9,000 kg"],
      ["Length", "20 ft / 6.1 m"],
      ["GPS", "Live + temperature logger"],
      ["Temperature", "−18 °C to +8 °C"],
      ["In fleet", "64"],
    ],
    pos: "22% 50%",
  },
  {
    big: "14",
    name: "14-wheel trailer",
    use: "Steel coils, cement and machinery: heavy loads on the NH44 corridor to Nagpur and Delhi.",
    specs: [
      ["Payload", "32,000 kg"],
      ["Length", "40 ft / 12.2 m"],
      ["GPS", "Live, 30 s ping"],
      ["Temperature", "Ambient"],
      ["In fleet", "96"],
    ],
    pos: "70% 80%",
  },
  {
    big: "19",
    name: "19-ft LCV",
    use: "Part loads and city deliveries inside Hyderabad, Bengaluru and Pune, where big trucks can't go by day.",
    specs: [
      ["Payload", "7,000 kg"],
      ["Length", "19 ft / 5.8 m"],
      ["GPS", "Live, 15 s ping"],
      ["Temperature", "Ambient"],
      ["In fleet", "110"],
    ],
    pos: "85% 45%",
  },
];

export default function Fleet() {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      // Desktop: pin and slide the track sideways with the scroll (transform only).
      mm.add("(min-width: 1024px) and (prefers-reduced-motion: no-preference)", () => {
        const track = root.current!.querySelector<HTMLElement>(".fleet-track")!;
        const distance = () => track.scrollWidth - window.innerWidth;
        gsap.to(track, {
          x: () => -distance(),
          ease: "none",
          scrollTrigger: {
            trigger: root.current!.querySelector(".fleet-pin"),
            start: "top top",
            end: () => `+=${distance()}`,
            scrub: 0.6,
            pin: true,
            anticipatePin: 1,
            invalidateOnRefresh: true,
          },
        });
      });
    },
    { scope: root },
  );

  return (
    <section ref={root} id="fleet" aria-labelledby="fleet-title" className="relative">
      <div className="fleet-pin relative overflow-hidden lg:h-svh">
        <div className="fleet-track">
        <div className="fleet-head">
          <Milestone n="03" />
          <h2 id="fleet-title" className="mt-6 font-display text-[clamp(56px,6.4vw,104px)] leading-[0.88] uppercase">
            The fleet
          </h2>
          <p className="mt-4 max-w-[36ch] text-[17px] leading-[1.6] text-muted">
            480 trucks in four classes, all owned, all tracked.
          </p>
        </div>

        <ul className="fleet-list" aria-label="Vehicle classes">
          {CLASSES.map((c) => (
            <li key={c.name} className="fleet-panel">
              <Picture
                name="fleet-side"
                alt={`${c.name}, side view`}
                sizes="(min-width: 1024px) 44vw, 86vw"
                className="fleet-photo"
                imgClassName="h-full w-full object-cover"
                style={{ "--pos": c.pos } as React.CSSProperties}
              />
              <div className="fleet-info">
                <span className="fleet-big" aria-hidden="true">
                  {c.big}
                </span>
                <h3 className="relative font-display text-[clamp(40px,3.6vw,60px)] leading-[0.92] uppercase">{c.name}</h3>
                <p className="mt-3 max-w-[40ch] text-[15px] leading-[1.55] text-muted">{c.use}</p>
                <table className="mt-6 w-full max-w-[380px] font-mono text-[13px]">
                  <tbody>
                    {c.specs.map(([k, v]) => (
                      <tr key={k} className="border-t border-line">
                        <th scope="row" className="py-2 pr-4 text-left font-normal text-muted">
                          {k}
                        </th>
                        <td className="py-2 text-right">{v}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </li>
          ))}
        </ul>
        </div>
      </div>
    </section>
  );
}
