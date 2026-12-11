"use client";

/*
 * The "driving" illusion. Everything here animates transform/opacity only.
 *
 * Road geometry comes from scripts/make-motion.mjs, which measured the painted
 * lane dashes on 03-road.png: on a flat road seen from a fixed height, a point
 * Z units away sits 1/Z pixels below the horizon. Dashes are evenly spaced in Z,
 * so moving them toward the camera is just Z -= speed * t.
 */

import data from "./motion-data.json";
import { gsap } from "./gsap";

export const MOTION = data;

/**
 * The continuous "driving" illusion: lane dashes and studs flowing toward the
 * camera, spinning wheel overlays and passing streetlight sweeps. Switched off:
 * on a frozen truck photo it read as the road sliding, not the truck driving.
 * The hero now drives the truck toward the camera on scroll instead
 * (lib/approach.ts). Flip to true to bring the illusion back.
 */
export const DRIVE_FX = false;
/** Streetlight sweeps only make sense while the truck is moving on its own. */
export const SWEEPS = DRIVE_FX;
const V = data.vanish;
const P = data.period;
/** Nearest depth we draw: well below the bottom of the plate (off-screen). */
const Z_MIN = 1 / (data.image.h - V.y + 320);

/** Dash periods per second. ~1.1 reads as steady highway speed without being frantic. */
const ROAD_SPEED = 1.15;
/** Seconds per wheel turn (with the blur, faster starts to strobe). */
const WHEEL_TURN = 0.62;

const pool = (zMax: number) => Math.ceil((zMax + P - Z_MIN) / P) + 1;
export const LANE_POOLS = data.lanes.map((l) => pool(l.zMax + l.period - P));
export const STUD_POOLS = data.studs.map((s) => pool(s.zMax));

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const wrap = (v: number, m: number) => ((v % m) + m) % m;

/** Writes opacity only when it actually changes (most dashes sit at 1). */
function setOpacity(el: HTMLElement, a: number) {
  const v = a.toFixed(2);
  if (el.dataset.o !== v) {
    el.dataset.o = v;
    el.style.opacity = v;
  }
}

/** Places every dash/stud for a given travelled distance s (in Z units). */
function renderRoad(dashes: HTMLElement[][], studs: HTMLElement[][], s: number) {
  data.lanes.forEach((lane, li) => {
    const els = dashes[li];
    const LP = lane.period;
    const span = els.length * LP;
    const ang = Math.atan2(lane.uy, lane.ux);
    for (let j = 0; j < els.length; j++) {
      const zN = Z_MIN + wrap(lane.phase + j * LP - s - Z_MIN, span);
      const zF = zN + lane.duty * LP;
      const dyN = 1 / zN, dyF = 1 / zF;
      const tN = dyN / lane.uy, tF = dyF / lane.uy;
      const x = V.x + lane.ux * tF;
      const y = V.y + lane.uy * tF;
      const len = tN - tF;
      const thick = Math.max(0.6, lane.thick * 0.5 * (dyN + dyF));
      // Fade in where the static (unremoved) far dashes take over.
      const a = 1 - smooth(lane.zMax - 0.45 * LP, lane.zMax + 0.15 * LP, zF);
      const el = els[j];
      el.style.transform = `translate(${x.toFixed(2)}px,${(y - 5).toFixed(2)}px) rotate(${ang}rad) scale(${(len / 100).toFixed(4)},${(thick / 10).toFixed(4)})`;
      setOpacity(el, a);
    }
  });
  data.studs.forEach((stud, si) => {
    const els = studs[si];
    const span = els.length * P;
    for (let j = 0; j < els.length; j++) {
      const z = Z_MIN + wrap(stud.phase + j * P - s - Z_MIN, span);
      const dy = 1 / z;
      const t = dy / stud.uy;
      const x = V.x + stud.ux * t;
      const y = V.y + stud.uy * t;
      const w = stud.size * dy;
      const a = 1 - smooth(stud.zMax - 0.3 * P, stud.zMax + 0.1 * P, z);
      const el = els[j];
      el.style.transform = `translate(${(x - 5).toFixed(2)}px,${(y - 5).toFixed(2)}px) scale(${(w / 10).toFixed(4)},${((w * 0.36) / 10).toFixed(4)})`;
      setOpacity(el, a);
    }
  });
}

/** Static road (reduced motion): dashes exactly where they were painted. */
export function placeRoad(scope: HTMLElement) {
  const { dashes, studs } = collect(scope);
  renderRoad(dashes, studs, 0);
}

function collect(scope: HTMLElement) {
  const dashes = data.lanes.map((_, i) => Array.from(scope.querySelectorAll<HTMLElement>(`[data-dash="${i}"]`)));
  const studs = data.studs.map((_, i) => Array.from(scope.querySelectorAll<HTMLElement>(`[data-stud="${i}"]`)));
  return { dashes, studs };
}

type DriveOptions = {
  /** Moving lane dashes and studs. */
  road: boolean;
  /** Spinning wheel overlays (when false the overlays are not rendered at all). */
  spin: boolean;
  /** Dust/haze drift. */
  haze: boolean;
  sweeps: boolean;
};

/** Where the tyres meet the road, in plate px: the suspension pivots here. */
const GROUND = { x: 1500, y: 1000 };

/**
 * Starts the continuous driving loops. Call inside a gsap.context / useGSAP so
 * the tweens are reverted on cleanup. Returns pause/resume (used to idle the
 * loops while the hero is off-screen) and a kill for the non-tween parts.
 */
export function startDriving(scope: HTMLElement, { road, spin: spinOn, haze: hazeOn, sweeps }: DriveOptions) {
  const q = gsap.utils.selector(scope);
  const { dashes, studs } = collect(scope);
  let running = true;

  /* Road: one ticker callback, ~30 transform writes per frame. */
  let s = 0;
  const speed = ROAD_SPEED * P; // Z units per second
  const tick = (_t: number, dt: number) => {
    if (!running) return;
    s += (Math.min(dt, 50) / 1000) * speed;
    if (s > 1000 * P) s -= 1000 * P;
    renderRoad(dashes, studs, s);
  };
  renderRoad(dashes, studs, 0);
  if (road) gsap.ticker.add(tick);

  /* Tyres: same angular speed for every wheel (they are the same size in reality). */
  const spin = spinOn ? gsap.to(q(".wheel-spin"), { rotation: "+=360", duration: WHEEL_TURN, ease: "none", repeat: -1 }) : null;

  /* Suspension: random small bumps. */
  const body = q(".truck-body")[0];
  const wheels = q(".truck-wheels")[0];
  let bumpBody: gsap.core.Tween | null = null;
  let bumpWheels: gsap.core.Tween | null = null;
  if (wheels) {
    // Separate wheel overlays: the body bobs and the wheels follow at 30%.
    gsap.set(body, { transformOrigin: "46% 76%" });
    const bump = () => {
      if (!running) return;
      const y = gsap.utils.random(-1.9, 0.35);
      const r = gsap.utils.random(-0.2, 0.2);
      const d = gsap.utils.random(0.14, 0.42);
      bumpBody = gsap.to(body, { y, rotation: r, duration: d, ease: "sine.inOut", onComplete: bump });
      bumpWheels = gsap.to(wheels, { y: y * 0.3, duration: d, ease: "sine.inOut" });
    };
    bump();
  } else {
    // The photo's own wheels: stretch the truck up from where the tyres touch the
    // road (up to ~2 plate px at the roof), with a tiny rock. The tyres stay put.
    gsap.set(body, { transformOrigin: `${GROUND.x}px ${GROUND.y}px` });
    const bump = () => {
      if (!running) return;
      bumpBody = gsap.to(body, {
        scaleY: gsap.utils.random(0.9996, 1.0026),
        rotation: gsap.utils.random(-0.1, 0.1),
        duration: gsap.utils.random(0.16, 0.45),
        ease: "sine.inOut",
        onComplete: bump,
      });
    };
    bump();
  }

  /* Dust: the haze drifts back and out from the truck, very slowly. */
  const haze = hazeOn
    ? gsap.fromTo(
        q(".truck-haze"),
        { xPercent: 0, scale: 1, opacity: 1 },
        { xPercent: -1.6, scale: 1.035, opacity: 0.82, transformOrigin: "40% 78%", duration: 6.5, ease: "sine.inOut", yoyo: true, repeat: -1 },
      )
    : null;

  /* Passing streetlights: a warm band slides front -> back every 3-5 s. */
  let sweepCall: gsap.core.Tween | null = null;
  let sweepTween: gsap.core.Timeline | null = null;
  const band = q(".sweep-band")[0];
  const sweep = () => {
    if (!running || !sweeps) return;
    const d = gsap.utils.random(1.1, 1.5);
    sweepTween = gsap
      .timeline({
        onComplete: () => {
          sweepCall = gsap.delayedCall(gsap.utils.random(3, 5), sweep);
        },
      })
      .fromTo(band, { xPercent: 34 }, { xPercent: -34, duration: d, ease: "none" }, 0)
      .fromTo(band, { autoAlpha: 0 }, { autoAlpha: 1, duration: d * 0.25, ease: "sine.out" }, 0)
      .to(band, { autoAlpha: 0, duration: d * 0.3, ease: "sine.in" }, d * 0.7);
  };
  if (sweeps) sweepCall = gsap.delayedCall(gsap.utils.random(1.5, 3), sweep);

  const all = () => [spin, haze, bumpBody, bumpWheels, sweepCall, sweepTween].filter(Boolean) as gsap.core.Animation[];

  return {
    pause() {
      if (!running) return;
      running = false;
      all().forEach((a) => a.pause());
    },
    resume() {
      if (running) return;
      running = true;
      all().forEach((a) => a.resume());
    },
    kill() {
      running = false;
      gsap.ticker.remove(tick);
      all().forEach((a) => a.kill());
    },
  };
}
