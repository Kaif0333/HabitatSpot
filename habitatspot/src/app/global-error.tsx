"use client";

import { useEffect, type CSSProperties } from "react";

import "./globals.css";
import { SpotFlat } from "@/components/visuals/spot/SpotFlat";
import { TippedStake } from "@/components/visuals/spot/scenes/SceneProps";

/**
 * The total-failure screen.
 *
 * Plain English: this is the one that appears when even the frame around the
 * page has fallen over. Because there is no frame left, this file has to be a
 * whole web page on its own — its own `<html>`, its own `<body>`, its own
 * stylesheet. That is the framework's rule, not a choice of ours.
 *
 * The rule that shapes everything below: **this screen must never be the thing
 * that fails.** So it leans on nothing. No mode provider, no 3D mascot, no
 * fonts to fetch — the flat SVG Spot and the same tipped clay stake as the 404,
 * drawn straight from the colour settings, and one button.
 *
 * Two small stand-ins for the frame it lost:
 *  - the web fonts are not loaded here, so the two font settings are pointed at
 *    the reader's own system fonts. Every other setting on the page — colour,
 *    corner, shadow, spacing — is the real one, from `globals.css`;
 *  - the mode and the light-or-dark choice are put back after the screen
 *    appears, so a visitor in dark mode does not get a white flash.
 */

/** The art box, and Spot inside it: the same 35 % of the box height the scenes use. */
const ART_BOX = 220;
const SPOT_SIZE = 111;

/**
 * The reader's own system fonts, in place of ours. Not a design choice — the
 * fonts simply are not loaded on this page, and a missing font setting would
 * otherwise leave the whole screen in the browser's default serif.
 */
const SYSTEM_FONTS = {
  "--font-geist-sans":
    "ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
  "--font-geist-mono": "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
} as CSSProperties;

export default function GlobalError({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  // Put the visitor's mode and theme back on the page. This runs after the
  // screen is on screen, so it can never hold the screen up, and every step is
  // wrapped because a browser with storage switched off must not break the one
  // page whose job is to survive.
  useEffect(() => {
    try {
      const root = document.documentElement;
      const mode = localStorage.getItem("hs:mode");
      if (mode === "stay" || mode === "buy" || mode === "jobs") root.dataset.mode = mode;
      const stored = localStorage.getItem("hs:theme");
      const dark = stored ? stored === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
      root.classList.toggle("dark", dark);
    } catch {
      // A visitor with storage blocked simply gets the light Stay palette.
    }
  }, []);

  return (
    <html lang="en" data-mode="stay" style={SYSTEM_FONTS} suppressHydrationWarning>
      <body className="min-h-screen bg-hs-ground text-hs-ink antialiased">
        <title>Something went badly wrong · HabitatSpot</title>
        <main className="mx-auto flex min-h-screen w-full max-w-hs-content items-center justify-center px-hs-gutter py-hs-section">
          <section className="flex w-full max-w-[560px] flex-col items-center gap-6 text-center sm:flex-row sm:items-center sm:gap-8 sm:text-start">
            <div
              aria-hidden="true"
              className="relative shrink-0"
              style={{ width: ART_BOX, height: ART_BOX }}
            >
              <TippedStake />
              <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
                <SpotFlat expression="oops" size={SPOT_SIZE} />
              </div>
            </div>

            <div className="flex min-w-0 flex-col items-center gap-2 sm:items-start">
              <h1 className="hs-display text-[22px] font-semibold leading-[1.15] sm:text-[26px]">
                The whole page fell over
              </h1>
              <p className="max-w-[34ch] text-[15px] leading-[1.5] text-hs-muted">
                Not a page you asked for — the frame around it. Reloading almost always clears it. If
                it happens twice, it is ours to fix and we already know.
              </p>
              {error.digest && (
                <p className="pt-1 text-[13px] leading-snug text-hs-muted">
                  Reference{" "}
                  <span className="hs-tabular rounded-hs-bar bg-hs-ground-2 px-1.5 py-0.5 font-mono text-hs-ink-2">
                    {error.digest}
                  </span>
                </p>
              )}
              <div className="flex flex-wrap items-center justify-center gap-4 pt-3 sm:justify-start">
                <button
                  type="button"
                  onClick={() => retry()}
                  className="hs-tap inline-flex items-center rounded-hs-control bg-hs-accent px-5 py-3 text-[15px] font-medium text-hs-on-accent shadow-hs-rest transition-[transform,box-shadow,filter] hs-dur-fast ease-hs-out hover:-translate-y-px hover:brightness-[1.06] hover:shadow-hs-lift focus-visible:hs-focus-ring motion-reduce:hover:translate-y-0 active:translate-y-px"
                >
                  Reload the page
                </button>
                {/* A plain link, on purpose, and the one place on the site that
                    is allowed one: this screen appears when the frame around
                    the page has fallen over, so the site's own in-page
                    navigation is exactly the thing we cannot lean on. An
                    ordinary link is the browser's job and always works. */}
                {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
                <a
                  href="/"
                  className="text-[14px] font-medium text-hs-accent-ink underline underline-offset-4 focus-visible:hs-focus-ring"
                >
                  Go to the front door
                </a>
              </div>
            </div>
          </section>
        </main>
      </body>
    </html>
  );
}
