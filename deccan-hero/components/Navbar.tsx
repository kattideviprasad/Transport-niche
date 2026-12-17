"use client";

import { useEffect, useRef, useState } from "react";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";
import { scrollToTarget } from "@/lib/scroll";

const LINKS = [
  { id: "services", label: "Services" },
  { id: "network", label: "Network" },
  { id: "fleet", label: "Fleet" },
  { id: "track", label: "Track" },
  { id: "quote", label: "Contact" },
];

export default function Navbar() {
  const root = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState<string | null>(null);
  const [open, setOpen] = useState(false);

  useGSAP(
    () => {
      // Shrinks a touch over the first 160px of scroll (transform only).
      gsap.to(".nav-pill", {
        scale: 0.965,
        y: -6,
        ease: "none",
        scrollTrigger: { start: 0, end: 160, scrub: 0.4 },
      });

      // Active link: the section crossing the middle of the screen.
      LINKS.forEach(({ id }) => {
        const el = document.getElementById(id);
        if (!el) return;
        ScrollTrigger.create({
          trigger: el,
          start: "top 55%",
          end: "bottom 55%",
          // Measured after the pinned sections add their spacing.
          refreshPriority: -1,
          onToggle: (self) => {
            if (self.isActive) setActive(id);
            else setActive((cur) => (cur === id ? null : cur));
          },
        });
      });
    },
    { scope: root },
  );

  // Close the mobile menu with Escape.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const go = (id: string) => (e: React.MouseEvent) => {
    e.preventDefault();
    setOpen(false);
    scrollToTarget(`#${id}`);
    history.replaceState(null, "", `#${id}`);
  };

  return (
    <div
      ref={root}
      data-intro-nav
      className="invisible pointer-events-none fixed inset-x-0 top-5 z-50 flex justify-center px-3 md:top-6 md:px-4"
    >
      <div className="pointer-events-auto relative w-full max-w-[980px]">
        <nav
          aria-label="Main"
          className="nav-pill relative flex h-14 w-full items-center justify-between rounded-full pl-5 pr-2"
        >
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              setOpen(false);
              scrollToTarget("#top", 0);
            }}
            className="flex items-center gap-2.5 rounded-full text-[15px] font-bold tracking-[-0.01em]"
          >
            <span className="lamp-dot" aria-hidden="true" />
            <span>
              Deccan Freight<span className="max-[380px]:hidden"> Lines</span>
            </span>
          </a>

          <ul className="hidden items-center gap-1 text-[14px] font-medium md:flex">
            {LINKS.map((l) => (
              <li key={l.id}>
                <a
                  href={`#${l.id}`}
                  onClick={go(l.id)}
                  aria-current={active === l.id ? "location" : undefined}
                  className="nav-link"
                >
                  {l.label}
                </a>
              </li>
            ))}
          </ul>

          <div className="flex items-center gap-1.5">
            <a
              href="#quote"
              onClick={go("quote")}
              className="btn-amber inline-flex h-10 items-center rounded-full px-4 text-[14px] font-bold md:px-5"
            >
              Get a quote
            </a>
            <button
              type="button"
              className="nav-menu-btn md:hidden"
              aria-expanded={open}
              aria-controls="mobile-menu"
              onClick={() => setOpen((o) => !o)}
            >
              <span className="sr-only">{open ? "Close menu" : "Open menu"}</span>
              <span aria-hidden="true" className={`burger ${open ? "is-open" : ""}`}>
                <span />
                <span />
              </span>
            </button>
          </div>
        </nav>

        <div id="mobile-menu" hidden={!open} className="mobile-menu md:hidden">
          <ul>
            {LINKS.map((l) => (
              <li key={l.id}>
                <a href={`#${l.id}`} onClick={go(l.id)} aria-current={active === l.id ? "location" : undefined}>
                  {l.label}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
