"use client";

import { useRef } from "react";
import { gsap, useGSAP } from "@/lib/gsap";

const LINKS = ["Services", "Fleet", "Coverage", "Track shipment", "About"];

export default function Navbar() {
  const root = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      // Shrinks a touch and turns more opaque over the first 160px of scroll.
      gsap
        .timeline({
          defaults: { ease: "none" },
          scrollTrigger: { start: 0, end: 160, scrub: 0.4 },
        })
        .to(".nav-pill", { scale: 0.955, y: -6 }, 0)
        .to(".nav-solid", { opacity: 1 }, 0);
    },
    { scope: root },
  );

  return (
    <div
      ref={root}
      data-intro-nav
      className="invisible pointer-events-none fixed inset-x-0 top-6 z-50 flex justify-center px-4"
    >
      <nav
        aria-label="Main"
        className="nav-pill pointer-events-auto relative flex h-14 w-full max-w-[940px] items-center justify-between rounded-full pl-5 pr-2"
      >
        <span className="nav-solid pointer-events-none absolute inset-0 rounded-full bg-[rgb(28_27_31/0.72)] opacity-0" />

        <a href="#" className="relative flex items-center gap-2.5 rounded-full text-[15px] font-bold tracking-[-0.01em]">
          <span className="relative inline-block size-2.5 rounded-full bg-amber shadow-[0_0_0_4px_rgb(232_162_74/0.18)]" />
          Deccan Freight
        </a>

        <ul className="relative hidden items-center gap-7 text-[14px] font-medium text-paper/70 md:flex">
          {LINKS.map((l) => (
            <li key={l}>
              <a href="#" className="rounded transition-colors duration-200 hover:text-paper">
                {l}
              </a>
            </li>
          ))}
        </ul>

        <a
          href="#quote"
          className="btn-amber relative inline-flex h-10 items-center rounded-full px-5 text-[14px] font-bold"
        >
          Get a quote
        </a>
      </nav>
    </div>
  );
}
