"use client";

import { useId, useRef, useState } from "react";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";
import Milestone from "../Milestone";

type Stop = { place: string; note: string; time: string };
type Shipment = { id: string; from: string; to: string; truck: string; stops: Stop[]; current: number };

/* Demo data only: three sample lanes, picked from the ID's digits. */
const LANES: Omit<Shipment, "id" | "current">[] = [
  {
    from: "Hyderabad",
    to: "Delhi",
    truck: "TS 08 UB 4471, 32-ft MXL",
    stops: [
      { place: "Picked up, Medchal hub", note: "Sealed, 14 pallets", time: "16 Dec, 21:40" },
      { place: "Adilabad", note: "NH44 checkpost", time: "17 Dec, 01:55" },
      { place: "Nagpur", note: "Driver change", time: "17 Dec, 06:20" },
      { place: "Sagar", note: "Fuel stop", time: "17 Dec, 14:30" },
      { place: "Gwalior", note: "NH44", time: "17 Dec, 21:10" },
      { place: "Delivered, Okhla, Delhi", note: "With e-POD", time: "18 Dec, 06:00" },
    ],
  },
  {
    from: "Hyderabad",
    to: "Bengaluru",
    truck: "TS 07 UC 1186, 20-ft reefer",
    stops: [
      { place: "Picked up, Medchal hub", note: "Set to 4 °C", time: "16 Dec, 22:15" },
      { place: "Kurnool", note: "4.1 °C, NH44", time: "17 Dec, 01:30" },
      { place: "Anantapur", note: "3.9 °C, driver change", time: "17 Dec, 04:05" },
      { place: "Delivered, Hoskote, Bengaluru", note: "With e-POD and temperature log", time: "17 Dec, 08:40" },
    ],
  },
  {
    from: "Hyderabad",
    to: "Pune",
    truck: "TS 09 UA 9023, 14-wheel trailer",
    stops: [
      { place: "Picked up, Patancheru", note: "Steel coils, 28 t", time: "16 Dec, 20:50" },
      { place: "Zaheerabad", note: "NH65", time: "16 Dec, 22:35" },
      { place: "Solapur", note: "Weighbridge", time: "17 Dec, 03:10" },
      { place: "Indapur", note: "NH65", time: "17 Dec, 05:45" },
      { place: "Delivered, Chakan, Pune", note: "With e-POD", time: "17 Dec, 10:20" },
    ],
  },
];

const ID_RE = /^DFL-(\d{2})-(\d{5})$/;
const SAMPLE = "DFL-24-08317";

function lookup(raw: string): Shipment {
  const id = raw.toUpperCase();
  const digits = id.replace(/\D/g, "");
  const lane = LANES[(Number(digits.slice(-1)) + 2) % LANES.length]; // DFL-24-08317 -> Delhi
  // The sample ID always shows a truck mid-route; others vary by digit.
  const current = Math.min(lane.stops.length - 1, 1 + (Number(digits.slice(-2, -1)) % (lane.stops.length - 1)));
  return { id, ...lane, current };
}

export default function Track() {
  const root = useRef<HTMLElement>(null);
  const inputId = useId();
  const errId = useId();
  // The panel never starts empty: it renders the sample shipment, and the
  // timeline plays once when the panel scrolls into view. Later lookups play at once.
  const [value, setValue] = useState(SAMPLE);
  const [error, setError] = useState<string | null>(null);
  const [ship, setShip] = useState<Shipment>(() => lookup(SAMPLE));
  const firstRun = useRef(true);

  // When a result renders, the amber line draws to the current stop and the truck drives there.
  useGSAP(
    () => {
      const list = root.current!.querySelector<HTMLElement>(".trk-list")!;
      const top = list.getBoundingClientRect().top;
      // Dot centres relative to the list (one read pass, then writes).
      const ys = Array.from(list.querySelectorAll<HTMLElement>(".trk-dot")).map((d) => {
        const r = d.getBoundingClientRect();
        return r.top - top + r.height / 2;
      });
      const first = ys[0];
      const target = ys[ship.current];
      const total = ys[ys.length - 1] - first;
      for (const sel of [".trk-rail", ".trk-progress"]) {
        const el = list.querySelector<HTMLElement>(sel)!;
        el.style.top = `${first}px`;
        el.style.height = `${total}px`;
      }
      list.querySelector<HTMLElement>(".trk-truck")!.style.top = `${first - 13}px`;
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const d = reduced ? 0 : 1.4;
      const tl = gsap.timeline({ paused: true });
      tl.fromTo(".trk-stop", { autoAlpha: 0, x: -8 }, { autoAlpha: 1, x: 0, duration: reduced ? 0 : 0.45, stagger: 0.06, ease: "power2.out" }, 0)
        .fromTo(".trk-progress", { scaleY: 0 }, { scaleY: total ? (target - first) / total : 0, duration: d, ease: "power2.inOut" }, reduced ? 0 : 0.2)
        .fromTo(".trk-truck", { y: 0 }, { y: target - first, duration: d, ease: "power2.inOut" }, "<");
      if (firstRun.current && !reduced) {
        // Auto demo: wait until the panel is on screen, then play once.
        tl.progress(0);
        ScrollTrigger.create({ trigger: list, start: "top 80%", once: true, onEnter: () => tl.play() });
      } else {
        tl.play();
      }
      firstRun.current = false;
    },
    { scope: root, dependencies: [ship], revertOnUpdate: true },
  );

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const v = value.trim().toUpperCase();
    if (!v) {
      setError("Enter a tracking ID, for example DFL-24-08317.");
      return;
    }
    if (!ID_RE.test(v)) {
      setError("Tracking IDs look like DFL-24-08317: DFL, the year, then five digits.");
      return;
    }
    setError(null);
    setValue(v);
    setShip(lookup(v));
  };

  const status =
    ship.current === ship.stops.length - 1
      ? "Delivered"
      : `In transit, past ${ship.stops[ship.current].place.replace(/^Picked up, /, "")}`;

  return (
    <section ref={root} id="track" aria-labelledby="track-title" className="relative px-[var(--gutter)] pb-20 pt-28 md:pb-24 md:pt-40">
      <div className="mx-auto grid max-w-[1400px] gap-14 md:grid-cols-12 md:gap-10">
        <div className="md:col-span-5">
          <div className="flex items-center gap-4">
            <Milestone n="04" />
            <span className="rounded-full px-3 py-1 text-[12px] font-bold text-sodium ring-1 ring-sodium/50">
              Demo: sample data, no live lookup
            </span>
          </div>
          <h2 id="track-title" className="mt-6 font-display text-[clamp(56px,6.4vw,104px)] leading-[0.88] uppercase">
            Where&rsquo;s my load?
          </h2>
          <p className="mt-5 max-w-[40ch] text-[17px] leading-[1.6] text-muted">
            Your tracking ID is on the lorry receipt and in the SMS we send at pickup.
          </p>

          <form onSubmit={submit} noValidate className="mt-8 max-w-[460px]">
            <label htmlFor={inputId} className="block text-[14px] font-bold">
              Tracking ID
            </label>
            <div className="mt-2 flex gap-2">
              <input
                id={inputId}
                value={value}
                onChange={(e) => {
                  setValue(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="DFL-24-08317"
                autoComplete="off"
                spellCheck={false}
                aria-invalid={!!error}
                aria-describedby={error ? errId : undefined}
                className="field min-w-0 flex-1 font-mono uppercase"
              />
              <button type="submit" className="btn-amber h-12 shrink-0 rounded-full px-6 text-[15px] font-bold">
                Track
              </button>
            </div>
            {error ? (
              <p id={errId} role="alert" className="mt-2 text-[14px] text-lamp">
                {error}
              </p>
            ) : (
              <p className="mt-2 text-[14px] text-muted">
                Try{" "}
                <button type="button" className="font-mono text-paper underline decoration-line underline-offset-4 hover:decoration-sodium" onClick={() => setValue("DFL-24-08317")}>
                  DFL-24-08317
                </button>
              </p>
            )}
          </form>
        </div>

        <div className="md:col-span-7">
          <div className="trk-panel" aria-live="polite">
              <>
                <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 border-b border-line pb-5">
                  <div>
                    <p className="font-mono text-[14px] text-muted">{ship.id}</p>
                    <p className="mt-1 text-[24px] font-bold tracking-[-0.02em]">
                      {ship.from} to {ship.to}
                    </p>
                  </div>
                  <div className="text-left sm:text-right">
                    <p className="text-[15px] font-bold text-sodium">{status}</p>
                    <p className="mt-1 font-mono text-[13px] text-muted">{ship.truck}</p>
                  </div>
                </div>

                <ol className="trk-list relative mt-6">
                  <span className="trk-rail" aria-hidden="true" />
                  <span className="trk-progress" aria-hidden="true" />
                  <span className="trk-truck" aria-hidden="true">
                    <svg viewBox="0 0 24 16" width="22" height="15">
                      <path d="M1 3h12v9H1zM13 6h5l4 3v3h-9z" fill="var(--ink)" />
                      <circle cx="5" cy="13" r="2" fill="var(--ink)" />
                      <circle cx="17" cy="13" r="2" fill="var(--ink)" />
                    </svg>
                  </span>
                  {ship.stops.map((s, i) => {
                    const state = i < ship.current ? "done" : i === ship.current ? "now" : "next";
                    return (
                      <li key={s.place} className={`trk-stop is-${state}`} aria-current={state === "now" ? "step" : undefined}>
                        <span className="trk-dot" aria-hidden="true" />
                        <div className="flex flex-wrap items-baseline justify-between gap-x-6">
                          <p className="text-[16px] font-bold">{s.place}</p>
                          <p className="font-mono text-[13px] text-muted">
                            {state === "next" ? `ETA ${s.time}` : s.time}
                          </p>
                        </div>
                        <p className="text-[14px] text-muted">{s.note}</p>
                      </li>
                    );
                  })}
                </ol>
              </>
          </div>
        </div>
      </div>
    </section>
  );
}
