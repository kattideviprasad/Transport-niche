"use client";

import { useRef } from "react";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";
import Milestone from "../Milestone";
import Picture from "../Picture";

const STEPS = [
  {
    title: "Get a quote",
    text: "Tell us from where, to where, what and when. We reply with a rate within the hour.",
    meta: "within 60 min",
  },
  {
    title: "Pickup scheduled",
    text: "A truck and a driver are assigned. You get the vehicle number and the driver's phone number by SMS.",
    meta: "same evening",
  },
  {
    title: "Live tracking",
    text: "Follow the truck with your tracking ID, or get an SMS at every checkpoint on the way.",
    meta: "30 s GPS ping",
  },
  {
    title: "Delivered with e-POD",
    text: "The consignee signs on the driver's phone. The photo and signature reach your inbox in minutes.",
    meta: "e-POD by email",
  },
];

export default function Booking() {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const q = gsap.utils.selector(root);
      const steps = q(".bk-step") as HTMLElement[];
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        // The road line draws down as you scroll (scaleY: transform only)...
        gsap.fromTo(
          ".bk-line",
          { scaleY: 0 },
          { scaleY: 1, ease: "none", scrollTrigger: { trigger: q(".bk-road")[0], start: "top 65%", end: "bottom 65%", scrub: 0.4 } },
        );
        // ...and each step's streetlight switches on as the line passes it.
        steps.forEach((el) =>
          ScrollTrigger.create({
            trigger: el,
            start: "top 65%",
            onEnter: () => el.classList.add("is-lit"),
            onLeaveBack: () => el.classList.remove("is-lit"),
          }),
        );
      });
      mm.add("(prefers-reduced-motion: reduce)", () => {
        steps.forEach((el) => el.classList.add("is-lit"));
        gsap.set(".bk-line", { scaleY: 1 });
      });
    },
    { scope: root },
  );

  return (
    <section ref={root} id="booking" aria-labelledby="booking-title" className="relative px-[var(--gutter)] py-28 md:py-40">
      <div className="mx-auto grid max-w-[1400px] gap-14 md:grid-cols-12 md:gap-10">
        <figure className="md:col-span-6 lg:col-span-7">
          <div className="md:sticky md:top-24">
            <Picture
              name="hub-night"
              alt="Trucks in the loading bays of the Medchal hub at night, under floodlights"
              sizes="(min-width: 1024px) 56vw, (min-width: 768px) 48vw, 100vw"
              className="block aspect-[4/3] overflow-hidden rounded-[6px] md:aspect-[5/6] lg:aspect-[4/4.2]"
              imgClassName="h-full w-full object-cover"
            />
            <figcaption className="mt-3 flex justify-between gap-4 text-[13px] text-muted">
              <span>Medchal hub, Hyderabad. 38 loading bays, open all night.</span>
              <span className="font-mono">23:10</span>
            </figcaption>
          </div>
        </figure>

        <div className="md:col-span-6 lg:col-span-5">
          <Milestone n="06" />
          <h2 id="booking-title" className="mt-6 font-display text-[clamp(56px,6vw,96px)] leading-[0.88] uppercase">
            How booking works
          </h2>
          <p className="mt-5 max-w-[40ch] text-[17px] leading-[1.6] text-muted">
            Four steps from your first call to a signed delivery. Most loads go out the same night.
          </p>

          <ol className="bk-road relative mt-14">
            <span className="bk-asphalt" aria-hidden="true" />
            <span className="bk-line" aria-hidden="true" />
            {STEPS.map((s, i) => (
              <li key={s.title} className="bk-step">
                <span className="bk-lamp" aria-hidden="true">
                  <span className="bk-glow" />
                </span>
                <p className="font-mono text-[13px] text-muted">
                  Step {i + 1} <span className="ml-3 text-paper/60">{s.meta}</span>
                </p>
                <h3 className="mt-2 text-[24px] font-bold tracking-[-0.02em]">{s.title}</h3>
                <p className="mt-2 max-w-[44ch] text-[16px] leading-[1.6] text-muted">{s.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
