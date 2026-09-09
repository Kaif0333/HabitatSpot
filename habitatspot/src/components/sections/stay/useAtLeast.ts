"use client";

import { useSyncExternalStore } from "react";

/**
 * "Is the screen at least this wide?" — asked from code, for the two drawings
 * on this page that are sized with a number rather than a class.
 *
 * Plain English: nearly everything on the site changes size with the screen
 * through the stylesheet, which needs no code at all. Two objects on the Stay
 * page cannot do that — the moon-to-calendar object and the clay chat bubbles
 * are handed their size as a number, because the pieces inside them are laid
 * out from it. So this asks the browser the same question the stylesheet
 * asks, at the same two widths the stylesheet uses, and answers true or false.
 *
 * Three things it is careful about:
 *
 *  - The server has no screen, so it answers "no" and the page is built for a
 *    phone first. The browser corrects the answer in the same pass it takes
 *    over the page, before anybody has scrolled down to either drawing.
 *  - It listens for the answer changing — a tablet turning, a window being
 *    dragged narrower — and stops listening when the drawing leaves the page.
 *  - The widths are written once here and match the stylesheet's own steps:
 *    `md` is 768px and `lg` is 1024px. If those ever change in the stylesheet,
 *    they change here too, and nowhere else.
 */

/** The stylesheet's breakpoints, as the browser wants them asked. */
const QUERIES = {
  /** Tablets and up: the `md:` classes. */
  md: "(min-width: 48rem)",
  /** Laptops and up: the `lg:` classes. */
  lg: "(min-width: 64rem)",
} as const;

export type Breakpoint = keyof typeof QUERIES;

/** The server's answer: no screen, so not wide. */
function serverSnapshot() {
  return false;
}

export function useAtLeast(breakpoint: Breakpoint): boolean {
  const query = QUERIES[breakpoint];
  return useSyncExternalStore(
    (onChange) => {
      const media = window.matchMedia(query);
      media.addEventListener("change", onChange);
      return () => media.removeEventListener("change", onChange);
    },
    () => window.matchMedia(query).matches,
    serverSnapshot,
  );
}
