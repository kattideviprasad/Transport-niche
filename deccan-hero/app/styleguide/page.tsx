import type { Metadata } from "next";
import Milestone from "@/components/Milestone";

export const metadata: Metadata = {
  title: "Night-run palette — Deccan Freight Lines",
  robots: { index: false, follow: false },
};

const SWATCHES = [
  { name: "Night ink", hex: "#0F1925", from: "night sky, top 30%", dark: true },
  { name: "Night 2", hex: "#17212F", from: "night sky, mid", dark: true },
  { name: "Line", hex: "#263142", from: "sky by the skyline glow", dark: true },
  { name: "Sodium", hex: "#F0A315", from: "highway lamps, driver-cab.png" },
  { name: "Lamp", hex: "#ECB97C", from: "lit windows, skyline night" },
  { name: "Hub light", hex: "#DBA166", from: "yard floodlights, hub-night.png" },
  { name: "Dusk mauve", hex: "#7E7881", from: "evening horizon" },
  { name: "Dusk peach", hex: "#B69887", from: "evening horizon" },
  { name: "Milestone white", hex: "#EDEAE4", from: "NH milestone body" },
  { name: "Milestone yellow", hex: "#F5CB2E", from: "NH milestone cap" },
  { name: "Dawn peach", hex: "#DABDAA", from: "sky, dawn-highway.png" },
  { name: "Dawn gold", hex: "#E8AB78", from: "sunlit road, dawn-highway.png" },
  { name: "Paper", hex: "#F1EAE0", from: "text, 14.8:1 on night" },
  { name: "Muted", hex: "#A89E94", from: "text, 6.7:1 on night" },
];

export default function Styleguide() {
  return (
    <main className="min-h-svh bg-ink px-[var(--gutter)] py-16 text-paper">
      <div className="flex items-center gap-4">
        <Milestone n="00" />
        <h1 className="font-display text-[72px] leading-[0.9] uppercase">The night run</h1>
      </div>
      <p className="mt-4 max-w-[60ch] text-[17px] leading-[1.6] text-muted">
        Dusk in the hero, the night run through the middle, delivered by dawn in the footer. Every colour
        here was sampled from the site&rsquo;s own images.
      </p>

      <ul className="mt-12 grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-3">
        {SWATCHES.map((s) => (
          <li key={s.hex} className="overflow-hidden rounded-lg ring-1 ring-line">
            <div className="h-20" style={{ background: s.hex }} />
            <div className="bg-night-2 p-3">
              <p className="text-[14px] font-bold">{s.name}</p>
              <p className="font-mono text-[12px] text-muted">{s.hex}</p>
              <p className="mt-1 text-[12px] leading-snug text-muted">{s.from}</p>
            </div>
          </li>
        ))}
      </ul>

      <section className="mt-16 grid gap-10 md:grid-cols-2">
        <div>
          <p className="font-display text-[120px] leading-[0.85] uppercase">Hyderabad → Pune</p>
          <p className="mt-6 text-[28px] font-bold tracking-[-0.02em]">Satoshi carries the UI and the copy.</p>
          <p className="mt-2 max-w-[52ch] text-[17px] leading-[1.6] text-muted">
            Plain sentences with real routes and times: a 32-ft container leaves Medchal at 21:40 and is in
            Pune by 11:00.
          </p>
          <dl className="mt-6 flex flex-wrap gap-x-8 gap-y-2 font-mono text-[15px]">
            <div><dt className="sr-only">Tracking ID</dt><dd>DFL-24-08317</dd></div>
            <div><dt className="sr-only">Distance</dt><dd>560 km</dd></div>
            <div><dt className="sr-only">Temperature</dt><dd>2–8 °C</dd></div>
            <div><dt className="sr-only">Payload</dt><dd>21,000 kg</dd></div>
          </dl>
        </div>
        <div className="flex flex-col gap-6">
          <div className="flex gap-3">
            {["01", "02", "03", "04", "05", "06", "07"].map((n) => (
              <Milestone key={n} n={n} />
            ))}
          </div>
          <svg viewBox="0 0 400 140" className="w-full max-w-[520px]" aria-label="Route line sample">
            <path d="M20 110 C 120 100, 160 40, 380 30" fill="none" stroke="#F0A315" strokeOpacity="0.18" strokeWidth="10" strokeLinecap="round" />
            <path d="M20 110 C 120 100, 160 40, 380 30" fill="none" stroke="#F0A315" strokeWidth="2.2" strokeLinecap="round" />
            <circle cx="20" cy="110" r="5" fill="#F0A315" />
            <circle cx="380" cy="30" r="3.5" fill="#F1EAE0" />
          </svg>
          <a href="#" className="btn-amber inline-flex h-12 w-fit items-center rounded-full px-6 text-[15px] font-bold">
            Get a quote
          </a>
        </div>
      </section>
    </main>
  );
}
