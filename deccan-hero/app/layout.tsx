import type { Metadata, Viewport } from "next";
import { IBM_Plex_Mono, League_Gothic } from "next/font/google";
import "./globals.css";

/*
 * Display face for the big background word. Everything that uses it reads the
 * single CSS variable --font-display, so swapping fonts is a one-line change.
 *
 * To switch to Humane later: put the files in public/fonts (or app/fonts) and
 * replace this block with
 *
 *   import localFont from "next/font/local";
 *   const display = localFont({
 *     src: [{ path: "../public/fonts/Humane-Regular.woff2", weight: "400" }],
 *     variable: "--font-display",
 *     display: "swap",
 *   });
 */
const display = League_Gothic({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-display",
  display: "swap",
});

/* Data only: tracking IDs, specs, kilometres, times. */
const mono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-plex-mono",
  display: "swap",
});

const SITE = "https://transport-niche.vercel.app";
const DESCRIPTION =
  "Trucking from Hyderabad to 64 cities: full and part loads, 2–8 °C cold chain, over-dimensional cargo and 14-hour express lanes. 480 trucks, running through the night.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: "Deccan Freight Lines — trucking from Hyderabad, through the night",
  description: DESCRIPTION,
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    url: SITE,
    siteName: "Deccan Freight Lines",
    title: "Deccan Freight Lines — day ends, delivery doesn't",
    description: DESCRIPTION,
    locale: "en_IN",
    images: [{ url: "/og.jpg", width: 1200, height: 630, alt: "A Deccan Freight Lines container truck on a highway at night, headlights on" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Deccan Freight Lines — day ends, delivery doesn't",
    description: DESCRIPTION,
    images: ["/og.jpg"],
  },
};

export const viewport: Viewport = {
  themeColor: "#0F1925",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${display.variable} ${mono.variable} antialiased`}>
      <head>
        {/* Reopen at the top on reload (before the browser restores the old position). */}
        <script
          dangerouslySetInnerHTML={{
            __html: "history.scrollRestoration='manual';window.scrollTo(0,0);",
          }}
        />
        <link rel="preconnect" href="https://api.fontshare.com" crossOrigin="" />
        <link rel="preconnect" href="https://cdn.fontshare.com" crossOrigin="" />
        <link
          rel="stylesheet"
          href="https://api.fontshare.com/v2/css?f[]=satoshi@400,500,700&display=swap"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
