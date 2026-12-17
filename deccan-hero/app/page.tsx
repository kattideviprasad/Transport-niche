import Hero from "@/components/Hero";
import Navbar from "@/components/Navbar";
import SmoothScroll from "@/components/SmoothScroll";
import Services from "@/components/sections/Services";
import Network from "@/components/sections/Network";
import Fleet from "@/components/sections/Fleet";
import Track from "@/components/sections/Track";
import NightRun from "@/components/sections/NightRun";
import Booking from "@/components/sections/Booking";
import Quote from "@/components/sections/Quote";
import Footer from "@/components/sections/Footer";

export default function Home() {
  return (
    <>
      <noscript>
        <style>{`[data-stage],[data-intro-nav]{visibility:visible!important}`}</style>
      </noscript>
      <SmoothScroll />
      <Navbar />
      <main>
        {/* Dusk */}
        <Hero />
        {/* The night run */}
        <Services />
        <Network />
        <Fleet />
        <Track />
        <NightRun />
        <Booking />
        <Quote />
      </main>
      {/* Delivered by dawn */}
      <Footer />
    </>
  );
}
