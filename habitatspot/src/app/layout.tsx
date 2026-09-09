import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, Bricolage_Grotesque } from "next/font/google";
import { Suspense } from "react";
import "./globals.css";
import { ModeProvider } from "@/components/mode/ModeProvider";
import { SkipLink } from "@/components/layout/SkipLink";
import { ConsentBar } from "@/features/consent";
import { SITE_URL } from "@/server/seo/site";
import { JsonLd, siteWideSchema } from "@/lib/schema";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });
const display = Bricolage_Grotesque({
  variable: "--font-display",
  subsets: ["latin"],
  weight: "variable",
  axes: ["opsz"],
});

export const metadata: Metadata = {
  // The one address every other address on the site is measured from.
  //
  // Plain English: a share picture, a canonical link and a sitemap entry all
  // have to be a whole address — "https://…/og/root-1200x630.jpg", never
  // "/og/root-1200x630.jpg". Setting this once is what lets every page write
  // the short form and have the framework fill in the rest. Forgetting it is
  // the single most common reason a link posted into a chat app shows no
  // picture at all.
  //
  // The value comes from `src/server/seo/site.ts`, which reads it from one
  // setting, NEXT_PUBLIC_SITE_URL. The domain is not bought yet (founder
  // answer 9), so today that is habitatspot.vercel.app; the day it is bought,
  // this changes everywhere at once and no page moves.
  metadataBase: new URL(SITE_URL),
  title: { default: "HabitatSpot", template: "%s · HabitatSpot" },
  description: "Stays, property and jobs — direct from owners and employers. No brokers, no hidden fees.",
  applicationName: "HabitatSpot",
  manifest: "/manifest.webmanifest",
  icons: {
    // SVG first (it carries its own light/dark rule); the 32 and 16 px PNGs are
    // the fallback for browsers that ignore SVG favicons. Every file here is
    // written by `node scripts/export-icons.mjs` from the one master path.
    icon: [
      { url: "/favicon.svg", type: "image/svg+xml" },
      { url: "/icons/favicon-32.png", sizes: "32x32", type: "image/png" },
      { url: "/icons/favicon-16.png", sizes: "16x16", type: "image/png" },
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/icons/apple-touch-icon-180.png", sizes: "180x180", type: "image/png" }],
  },
  appleWebApp: {
    capable: true,
    title: "HabitatSpot",
    statusBarStyle: "default",
    startupImage: [
      { url: "/splash/splash-1284x2778.png", media: "(device-width: 428px) and (device-height: 926px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)" },
      { url: "/splash/splash-2778x1284.png", media: "(device-width: 428px) and (device-height: 926px) and (-webkit-device-pixel-ratio: 3) and (orientation: landscape)" },
      { url: "/splash/splash-1170x2532.png", media: "(device-width: 390px) and (device-height: 844px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)" },
      { url: "/splash/splash-2532x1170.png", media: "(device-width: 390px) and (device-height: 844px) and (-webkit-device-pixel-ratio: 3) and (orientation: landscape)" },
      { url: "/splash/splash-1125x2436.png", media: "(device-width: 375px) and (device-height: 812px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)" },
      { url: "/splash/splash-2436x1125.png", media: "(device-width: 375px) and (device-height: 812px) and (-webkit-device-pixel-ratio: 3) and (orientation: landscape)" },
      { url: "/splash/splash-828x1792.png", media: "(device-width: 414px) and (device-height: 896px) and (-webkit-device-pixel-ratio: 2) and (orientation: portrait)" },
      { url: "/splash/splash-1792x828.png", media: "(device-width: 414px) and (device-height: 896px) and (-webkit-device-pixel-ratio: 2) and (orientation: landscape)" },
      { url: "/splash/splash-750x1334.png", media: "(device-width: 375px) and (device-height: 667px) and (-webkit-device-pixel-ratio: 2) and (orientation: portrait)" },
      { url: "/splash/splash-1334x750.png", media: "(device-width: 375px) and (device-height: 667px) and (-webkit-device-pixel-ratio: 2) and (orientation: landscape)" },
      { url: "/splash/splash-2048x2732.png", media: "(device-width: 1024px) and (device-height: 1366px) and (-webkit-device-pixel-ratio: 2) and (orientation: portrait)" },
      { url: "/splash/splash-2732x2048.png", media: "(device-width: 1024px) and (device-height: 1366px) and (-webkit-device-pixel-ratio: 2) and (orientation: landscape)" },
    ],
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#faf6f0" },
    { media: "(prefers-color-scheme: dark)", color: "#161412" },
  ],
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

// Runs before paint so the stored mode/theme never flashes. It also marks the
// document as one where scripting is running (data-hs-js), which is what lets
// a page hold an arriving piece out of sight for its entrance: with scripting
// off the mark is never set, so nothing is ever hidden.
const bootScript = `(function(){try{document.documentElement.dataset.hsJs='1';var m=localStorage.getItem('hs:mode');var p=location.pathname.split('/')[1];var mode=(p==='stay'||p==='buy'||p==='jobs')?p:(m||'stay');document.documentElement.dataset.mode=mode;var t=localStorage.getItem('hs:theme');var d=t?t==='dark':matchMedia('(prefers-color-scheme: dark)').matches;document.documentElement.classList.toggle('dark',d);}catch(e){}})();`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      data-mode="stay"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} ${display.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: bootScript }} />
        {/*
          Who we are and what this site is, written for machines.

          Plain English: two small blocks of data — one saying HabitatSpot is a
          company, one saying this is its website — carrying the brand sentence
          word for word. They belong on every page, and this layout is the only
          place that means every page. Nothing here is hand-typed: the builders
          in src/lib/schema read the same facts the pages read.

          The "search this site" action is deliberately not here. It belongs on
          the front door alone, which adds it with searchActionSchema().
        */}
        <JsonLd id="hs-site-schema" data={siteWideSchema()} />
      </head>
      <body className="min-h-full flex flex-col bg-hs-ground text-hs-ink">
        {/*
          The first thing in the page, so it is the first thing a keyboard
          reaches: one press of the tab key on any page offers "Skip to the
          main content", and one press of enter jumps past the header.
          Invisible until it is focused.
        */}
        <SkipLink />
        <ModeProvider>{children}</ModeProvider>
        {/*
          The consent bar. It reads the request — who is signed in, which
          country, and whether the browser sent a "do not sell or share"
          signal — so it sits behind its own boundary and streams in after the
          page. The fallback is deliberately nothing: the page must never wait
          for it, and nothing on screen may move when it arrives.

          Most visits render nothing here at all. A signed-out visitor is never
          asked, because nothing is stored for them.
        */}
        <Suspense fallback={null}>
          <ConsentBar />
        </Suspense>
      </body>
    </html>
  );
}
