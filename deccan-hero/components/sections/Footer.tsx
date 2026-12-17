"use client";

import { useRef } from "react";
import { gsap, useGSAP } from "@/lib/gsap";
import { scrollToTarget } from "@/lib/scroll";
import Picture from "../Picture";

const LINKS = [
  { id: "services", label: "Services" },
  { id: "fleet", label: "Fleet" },
  { id: "network", label: "Network" },
  { id: "track", label: "Track" },
  { id: "quote", label: "Contact" },
];

/** The one hand-painted truck-art detail on the site: lotus, bunting border, Horn OK Please. */
function HornOkPlease() {
  return (
    <svg viewBox="0 0 220 104" width="220" height="104" role="img" aria-label="Hand-painted truck art: Horn OK Please, with a lotus">
      <rect x="2" y="2" width="216" height="100" rx="10" fill="#F4E3C8" stroke="#B3362B" strokeWidth="3" />
      {/* bunting along the top */}
      {Array.from({ length: 13 }, (_, i) => (
        <path key={i} d={`M${12 + i * 15.5} 8 l7.75 11 l7.75 -11 z`} fill={["#F5CB2E", "#2F7D4E", "#B3362B"][i % 3]} />
      ))}
      <path d="M10 8 H210" stroke="#3B2A22" strokeWidth="1.2" />
      {/* lotus */}
      <g transform="translate(44 66)">
        <path d="M0 14 C-22 12 -30 -2 -26 -8 C-16 -6 -6 2 0 14Z" fill="#D9577E" />
        <path d="M0 14 C22 12 30 -2 26 -8 C16 -6 6 2 0 14Z" fill="#D9577E" />
        <path d="M0 14 C-12 4 -12 -12 0 -24 C12 -12 12 4 0 14Z" fill="#E987A3" stroke="#B3362B" strokeWidth="1" />
        <path d="M0 14 C-8 6 -16 -6 -14 -16 C-6 -10 -2 2 0 14Z" fill="#F2A9BC" />
        <path d="M0 14 C8 6 16 -6 14 -16 C6 -10 2 2 0 14Z" fill="#F2A9BC" />
        <path d="M-24 17 H24" stroke="#2F7D4E" strokeWidth="3" strokeLinecap="round" />
      </g>
      <text x="146" y="58" textAnchor="middle" fontFamily="var(--font-display), 'League Gothic', sans-serif" fontSize="30" fill="#B3362B" stroke="#3B2A22" strokeWidth="0.8" letterSpacing="1">
        HORN OK
      </text>
      <text x="146" y="88" textAnchor="middle" fontFamily="var(--font-display), 'League Gothic', sans-serif" fontSize="26" fill="#2F7D4E" letterSpacing="3">
        PLEASE
      </text>
    </svg>
  );
}

export default function Footer() {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        // Night lifts off the dawn photo as you arrive (opacity only).
        gsap.fromTo(
          ".ft-night",
          { opacity: 1 },
          { opacity: 0, ease: "none", scrollTrigger: { trigger: root.current, start: "top bottom", end: "top 25%", scrub: true } },
        );
      });
      mm.add("(prefers-reduced-motion: reduce)", () => {
        gsap.set(".ft-night", { opacity: 0 });
      });
    },
    { scope: root },
  );

  return (
    <footer ref={root} id="dawn" aria-labelledby="dawn-title" className="relative">
      <div className="relative h-[62svh] min-h-[380px] overflow-hidden">
        <Picture
          name="dawn-highway"
          alt="A highway at dawn, the sky turning peach over the Deccan plateau"
          sizes="100vw"
          className="absolute inset-0 block"
          imgClassName="h-full w-full object-cover"
        />
        <div className="ft-night absolute inset-0 bg-ink" aria-hidden="true" />
        <div className="absolute inset-x-0 top-0 h-[38%] bg-gradient-to-b from-ink to-transparent" aria-hidden="true" />
        <div className="absolute inset-x-0 bottom-0 h-[30%] bg-gradient-to-b from-transparent to-dawn-peach" aria-hidden="true" />
      </div>

      <div className="dawn-panel px-[var(--gutter)] pb-10 pt-6 text-ink">
        <div className="mx-auto grid max-w-[1400px] gap-12 md:grid-cols-12">
          <div className="md:col-span-6">
            <h2 id="dawn-title" className="font-display text-[clamp(56px,6.4vw,104px)] leading-[0.88] uppercase">
              Delivered by dawn
            </h2>
            <p className="mt-4 max-w-[40ch] text-[17px] leading-[1.6] text-ink/75">
              Loaded at night in Medchal, unloaded by morning across the Deccan and beyond.
            </p>
          </div>
          <nav aria-label="Footer" className="md:col-span-3">
            <ul className="space-y-2 text-[16px] font-bold">
              {LINKS.map((l) => (
                <li key={l.id}>
                  <a
                    href={`#${l.id}`}
                    onClick={(e) => {
                      e.preventDefault();
                      scrollToTarget(`#${l.id}`);
                    }}
                    className="ft-link"
                  >
                    {l.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
          <address className="not-italic md:col-span-3">
            <p className="text-[16px] font-bold">Deccan Freight Lines</p>
            <p className="mt-1 text-[15px] leading-[1.6] text-ink/75">
              Plot 14, Transport Nagar
              <br />
              Medchal, Hyderabad 501401
            </p>
            <p className="mt-3 font-mono text-[14px]">+91 40 0000 0000</p>
            <div className="mt-6">
              <HornOkPlease />
            </div>
          </address>
        </div>

        <svg viewBox="0 0 1000 248" className="mt-14 block w-full" role="img" aria-label="Deccan">
          <text x="0" y="242" textLength="1000" lengthAdjust="spacingAndGlyphs" className="font-display" fontSize="320" fill="var(--ink)">
            DECCAN
          </text>
        </svg>

        <div className="mx-auto mt-6 flex max-w-[1400px] flex-wrap justify-between gap-3 border-t border-ink/20 pt-5 text-[13px] text-ink/75">
          <p>&copy; 2026 Deccan Freight Lines. A fictional brand, built as a portfolio project.</p>
          <p>Fictional address and phone numbers.</p>
        </div>
      </div>
    </footer>
  );
}
