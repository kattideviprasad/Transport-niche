import Hero from "@/components/Hero";
import Navbar from "@/components/Navbar";
import SmoothScroll from "@/components/SmoothScroll";

export default function Home() {
  return (
    <>
      <noscript>
        <style>{`[data-stage],[data-intro-nav]{visibility:visible!important}`}</style>
      </noscript>
      <SmoothScroll />
      <Navbar />
      <main>
        <Hero />

        {/* Placeholder so there is room to scroll past the hero. */}
        <section id="contact" className="relative bg-ink px-[var(--gutter)] pb-40 pt-32">
          <div className="grid max-w-[1180px] gap-10 md:grid-cols-[1.1fr_1fr] md:gap-20">
            <h2 className="text-[clamp(30px,3.4vw,48px)] font-bold leading-[1.06] tracking-[-0.025em] text-balance">
              Full loads, part loads and temperature-controlled freight, booked in one call.
            </h2>
            <div className="max-w-[52ch] space-y-5 text-[17px] leading-[1.6] text-paper/70">
              <p>
                Our trucks leave Hyderabad every night for Bengaluru, Chennai, Pune, Nagpur and
                60 more cities. Every consignment has a driver you can call and a live position you can
                check.
              </p>
              <p>Tell us what you&rsquo;re moving and where. We&rsquo;ll send a rate within the hour.</p>
            </div>
          </div>
        </section>
      </main>
    </>
  );
}
