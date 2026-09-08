import type { Metadata } from "next";

import { OfflineScene } from "./OfflineScene";

/**
 * "No connection" — the screen shown when the device cannot reach us.
 *
 * Plain English: when the site is installed on a phone, the part of it that
 * runs on the device keeps a copy of this one page. So when somebody opens
 * HabitatSpot in a tunnel, they get our own screen — Spot, a plain sentence and
 * a "Try again" button — instead of the browser's grey dinosaur.
 *
 * That is why this page is deliberately plain: no database, no session, no
 * pictures to fetch. It has to be a page that can be served entirely from the
 * visitor's own device, which is ticket HS-097's job to arrange.
 */
export const metadata: Metadata = {
  title: "No connection",
  description: "HabitatSpot cannot reach the network from this device right now.",
  // It is a screen, not a page anyone should find in a search result.
  robots: { index: false, follow: false },
};

export default function OfflinePage() {
  return (
    <main className="mx-auto flex w-full max-w-hs-content flex-1 items-center justify-center px-hs-gutter py-hs-section">
      <div className="flex w-full max-w-[560px] flex-col gap-9">
        {/* The scene's own headline is a level-two heading, because a scene is
            usually one part of a bigger page. Here it IS the page, so the page
            gets its own level-one heading for anyone using a screen reader. */}
        <h1 className="sr-only">No connection</h1>

        <OfflineScene />

        <div className="border-t border-hs-line pt-6 text-center sm:text-start">
          <p className="text-[13px] leading-snug text-hs-muted">
            This screen is kept on your own device, which is why you are reading it at all. A lost
            connection should never leave anyone looking at a browser error.
          </p>
        </div>
      </div>
    </main>
  );
}
