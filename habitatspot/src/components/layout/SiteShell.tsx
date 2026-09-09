import type { ReactNode } from "react";

import { Footer } from "./Footer";
import { Header } from "./Header";
import { ModeBackdrop } from "./ModeBackdrop";
import { ModeAddressSync, ModeDock } from "./ModeToggleDocked";
import { SHELL_WIDTH_CLASS, type ShellWidth } from "./shellWidth";

/**
 * The site shell — the furniture every public page sits inside.
 *
 * Plain English: header at the top, the page in the middle, footer at the
 * bottom, the mode's wash of colour behind all of it, and on a phone the mode
 * toggle docked at the bottom of the screen where a thumb can reach it.
 *
 * Two things are worth saying about how this is put together.
 *
 * **Nothing here waits for anything.** The whole shell is ordinary markup with
 * no database call and no "who is this?" check in it, so it is built once, ahead
 * of time, and appears the instant a page opens. The one piece that has to read
 * the request — the privacy link for visitors in the United States — sits
 * behind its own boundary at the very bottom of the footer and arrives a moment
 * later without moving anything.
 *
 * **It survives a page failing.** The header, the footer and the toggle are
 * part of the frame rather than part of the page, so when a page body breaks,
 * the framework replaces the body and leaves this alone. Somebody looking at a
 * broken Stay page can still press Buy and carry on.
 */
export function SiteShell({
  children,
  width,
}: {
  children: ReactNode;
  /** How wide the page is allowed to be. Mode pages are wide; the company's own pages are not. */
  width: ShellWidth;
}) {
  return (
    <>
      <ModeBackdrop />
      <ModeAddressSync />

      <Header width={width} />

      <main
        id="main"
        className={`mx-auto w-full flex-1 px-hs-gutter py-hs-section ${SHELL_WIDTH_CLASS[width]}`}
      >
        {children}
      </main>

      <Footer width={width} />

      {/* On a phone the toggle floats over the bottom of the screen, so the
          page keeps a strip of clear space underneath it — including the
          phone's own home bar. It is painted in the footer's own ground, so
          the footer runs to the very end of the page rather than stopping at
          a seam. Above the large breakpoint the toggle is in the header
          instead and this reserves nothing. */}
      <div aria-hidden="true" className="h-hs-bar-bottom-total bg-hs-ground-2 lg:hidden" />
      <ModeDock />
    </>
  );
}

export default SiteShell;
