"use client";

import type Lenis from "lenis";

/** The one Lenis instance (null when reduced motion turns smooth scrolling off). */
let lenis: Lenis | null = null;
export const setLenis = (l: Lenis | null) => {
  lenis = l;
};
export const getLenis = () => lenis;

/** Height of the fixed navbar plus breathing room, used as the scroll offset. */
export const NAV_OFFSET = 88;

/** Smooth-scroll to an element (Lenis), or jump natively when Lenis is off. */
export function scrollToTarget(target: string | HTMLElement, offset = -NAV_OFFSET) {
  const el = typeof target === "string" ? document.querySelector<HTMLElement>(target) : target;
  if (!el) return;
  if (lenis) {
    lenis.scrollTo(el, { offset, duration: 1.4 });
  } else {
    const y = el.getBoundingClientRect().top + window.scrollY + offset;
    window.scrollTo({ top: y, behavior: "auto" });
  }
  // Move keyboard focus with the scroll, without a second jump.
  if (!el.hasAttribute("tabindex")) el.setAttribute("tabindex", "-1");
  el.focus({ preventScroll: true });
}
