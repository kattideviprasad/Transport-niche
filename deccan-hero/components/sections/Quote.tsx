"use client";

import { useRef, useState } from "react";
import Milestone from "../Milestone";

const CITIES = [
  "Hyderabad", "Warangal", "Vijayawada", "Visakhapatnam", "Nagpur", "Pune", "Mumbai", "Bengaluru",
  "Chennai", "Kolkata", "Delhi", "Ahmedabad", "Indore", "Raipur", "Coimbatore", "Kochi",
];
const LOADS = ["Full truckload", "Part load", "Cold chain (2–8 °C / −18 °C)", "Over-dimensional cargo", "Express lane"];
/* Placeholder number: a fictional brand. */
const WHATSAPP = "https://wa.me/919000000000?text=" + encodeURIComponent("Hi Deccan Freight, I'd like a quote.");

type Fields = { from: string; to: string; load: string; weight: string; date: string; name: string; phone: string; whatsapp: boolean };
type Errors = Partial<Record<keyof Fields, string>>;

const EMPTY: Fields = { from: "", to: "", load: "", weight: "", date: "", name: "", phone: "", whatsapp: true };

/** Indian mobile: optional +91 / 91 / 0, then 10 digits starting 6-9. Returns the 10 digits or null. */
export function indianMobile(raw: string) {
  const d = raw.replace(/[\s\-().]/g, "").replace(/^(\+91|91|0)(?=\d{10}$)/, "");
  return /^[6-9]\d{9}$/.test(d) ? d : null;
}

function validate(f: Fields): Errors {
  const e: Errors = {};
  if (!f.from.trim()) e.from = "Enter the pickup city.";
  if (!f.to.trim()) e.to = "Enter the delivery city.";
  else if (f.from.trim() && f.from.trim().toLowerCase() === f.to.trim().toLowerCase()) e.to = "Pickup and delivery cities are the same.";
  if (!f.load) e.load = "Choose a load type.";
  const w = Number(f.weight);
  if (!f.weight) e.weight = "Enter the weight in kg.";
  else if (!Number.isFinite(w) || w <= 0) e.weight = "Weight must be a number above 0.";
  else if (w > 120000) e.weight = "Above 1,20,000 kg, call us for a project-cargo survey.";
  if (!f.date) e.date = "Pick a pickup date.";
  else if (f.date < new Date().toLocaleDateString("en-CA")) /* local YYYY-MM-DD */ e.date = "The pickup date is in the past.";
  if (!f.name.trim()) e.name = "Enter your name.";
  if (!f.phone.trim()) e.phone = "Enter a mobile number so we can call you.";
  else if (!indianMobile(f.phone)) e.phone = "Enter a 10-digit Indian mobile number, like 98765 43210.";
  return e;
}

const inr = new Intl.NumberFormat("en-IN");

export default function Quote() {
  const formRef = useRef<HTMLFormElement>(null);
  const [f, setF] = useState<Fields>(EMPTY);
  const [errors, setErrors] = useState<Errors>({});
  const [sent, setSent] = useState<Fields | null>(null);
  const doneRef = useRef<HTMLDivElement>(null);

  const set = <K extends keyof Fields>(k: K, v: Fields[K]) => {
    setF((o) => ({ ...o, [k]: v }));
    if (errors[k]) setErrors((o) => ({ ...o, [k]: undefined }));
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const errs = validate(f);
    setErrors(errs);
    const firstBad = (Object.keys(errs) as (keyof Fields)[])[0];
    if (firstBad) {
      formRef.current?.querySelector<HTMLElement>(`[name="${firstBad}"]`)?.focus();
      return;
    }
    setSent(f);
    requestAnimationFrame(() => doneRef.current?.focus());
  };

  const field = (k: keyof Fields) => ({
    id: `q-${k}`,
    name: k,
    "aria-invalid": !!errors[k],
    "aria-describedby": errors[k] ? `q-${k}-err` : undefined,
  });
  const err = (k: keyof Fields) =>
    errors[k] ? (
      <p id={`q-${k}-err`} className="mt-1.5 text-[13px] text-lamp">
        {errors[k]}
      </p>
    ) : null;

  return (
    <section id="quote" aria-labelledby="quote-title" className="relative px-[var(--gutter)] py-28 md:py-40">
      <div className="mx-auto grid max-w-[1400px] gap-14 lg:grid-cols-12 lg:gap-10">
        <div className="lg:col-span-4">
          <Milestone n="07" />
          <h2 id="quote-title" className="mt-6 font-display text-[clamp(64px,7vw,116px)] leading-[0.86] uppercase">
            Get a quote
          </h2>
          <p className="mt-5 max-w-[36ch] text-[17px] leading-[1.6] text-muted">
            We send a rate within the hour between 8 am and 11 pm. Requests after that are answered by 9 the next
            morning.
          </p>
          <div className="mt-8 flex flex-col items-start gap-3">
            <a href={WHATSAPP} target="_blank" rel="noopener noreferrer" className="btn-ghost inline-flex h-12 items-center gap-2.5 rounded-full px-5 text-[15px] font-bold">
              <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
                <path
                  fill="currentColor"
                  d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.7-1.4.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.7a2.7 2.7 0 0 0 1.8-1.3 2.2 2.2 0 0 0 .1-1.3c0-.1-.2-.2-.5-.3Z"
                />
              </svg>
              Chat on WhatsApp
            </a>
            <p className="text-[13px] text-muted">
              Or call the night desk: <span className="font-mono text-paper">+91 40 0000 0000</span>
            </p>
          </div>
        </div>

        <div className="lg:col-span-8">
          {sent ? (
            <div ref={doneRef} tabIndex={-1} className="quote-panel outline-none" role="status">
              <p className="font-mono text-[13px] text-sodium">Request received</p>
              <p className="mt-3 font-display text-[clamp(44px,5vw,76px)] leading-[0.9] uppercase">
                We&rsquo;ll call you within the hour.
              </p>
              <p className="mt-5 max-w-[52ch] text-[17px] leading-[1.6] text-muted">
                Thanks, {sent.name.trim().split(" ")[0]}. A rate for{" "}
                <span className="text-paper">
                  {inr.format(Number(sent.weight))} kg, {sent.load.toLowerCase()}, {sent.from} to {sent.to}
                </span>{" "}
                is on its way to <span className="font-mono text-paper">+91 {indianMobile(sent.phone)?.replace(/(\d{5})(\d{5})/, "$1 $2")}</span>
                {sent.whatsapp ? ", on WhatsApp too." : "."}
              </p>
              <button
                type="button"
                onClick={() => {
                  setSent(null);
                  setF(EMPTY);
                }}
                className="mt-8 text-[15px] font-bold underline decoration-line underline-offset-4 hover:decoration-sodium"
              >
                Send another request
              </button>
            </div>
          ) : (
            <form ref={formRef} onSubmit={submit} noValidate className="quote-panel grid gap-x-6 gap-y-6 sm:grid-cols-2">
              <div>
                <label htmlFor="q-from" className="q-label">From</label>
                <input {...field("from")} list="q-cities" autoComplete="off" placeholder="Hyderabad" className="field" value={f.from} onChange={(e) => set("from", e.target.value)} />
                {err("from")}
              </div>
              <div>
                <label htmlFor="q-to" className="q-label">To</label>
                <input {...field("to")} list="q-cities" autoComplete="off" placeholder="Pune" className="field" value={f.to} onChange={(e) => set("to", e.target.value)} />
                {err("to")}
              </div>
              <datalist id="q-cities">
                {CITIES.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
              <div>
                <label htmlFor="q-load" className="q-label">Load type</label>
                <select {...field("load")} className="field" value={f.load} onChange={(e) => set("load", e.target.value)}>
                  <option value="" disabled>
                    Choose one
                  </option>
                  {LOADS.map((l) => (
                    <option key={l}>{l}</option>
                  ))}
                </select>
                {err("load")}
              </div>
              <div>
                <label htmlFor="q-weight" className="q-label">Weight (kg)</label>
                <input {...field("weight")} inputMode="numeric" placeholder="12000" className="field font-mono" value={f.weight} onChange={(e) => set("weight", e.target.value.replace(/[^\d.]/g, ""))} />
                {err("weight")}
              </div>
              <div>
                <label htmlFor="q-date" className="q-label">Pickup date</label>
                <input {...field("date")} type="date" className="field font-mono" value={f.date} onChange={(e) => set("date", e.target.value)} />
                {err("date")}
              </div>
              <div>
                <label htmlFor="q-name" className="q-label">Your name</label>
                <input {...field("name")} autoComplete="name" placeholder="Anjali Reddy" className="field" value={f.name} onChange={(e) => set("name", e.target.value)} />
                {err("name")}
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="q-phone" className="q-label">Mobile number</label>
                <div className="flex">
                  <span className="field-prefix font-mono" aria-hidden="true">+91</span>
                  <input {...field("phone")} type="tel" inputMode="tel" autoComplete="tel-national" placeholder="98765 43210" className="field rounded-l-none font-mono" value={f.phone} onChange={(e) => set("phone", e.target.value)} />
                </div>
                {err("phone")}
              </div>
              <label className="flex cursor-pointer items-start gap-3 text-[15px] sm:col-span-2">
                <input type="checkbox" name="whatsapp" className="check mt-0.5" checked={f.whatsapp} onChange={(e) => set("whatsapp", e.target.checked)} />
                <span>
                  Send the rate on WhatsApp too
                  <span className="block text-[13px] text-muted">We only message about this request.</span>
                </span>
              </label>
              <div className="flex flex-wrap items-center gap-4 sm:col-span-2">
                <button type="submit" className="btn-amber h-13 rounded-full px-7 text-[16px] font-bold">
                  Request a quote
                </button>
                <p className="text-[13px] text-muted">Demo form: nothing is sent.</p>
              </div>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
