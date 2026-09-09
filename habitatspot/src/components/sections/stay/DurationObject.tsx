"use client";

import dynamic from "next/dynamic";

import { useAtLeast } from "./useAtLeast";

/**
 * The moon-to-calendar object, brought in only in the browser.
 *
 * Plain English: this is the approved gallery visual, unchanged — one vector
 * object that reshapes itself from a clay crescent moon (a night) into a
 * calendar tile (a month) and then into a fanned stack of pages with twelve
 * month dots (a year). It is not held in place and the page is not held for
 * it: it sits at the start of the row with the three lengths and changes as
 * the reader comes down to it. On a phone or a tablet it plays through once
 * as it comes on screen; on a laptop or desktop the reader's own scrolling
 * carries it through the change, and it settles on the year and stays there.
 *
 * It is smaller on a phone, where it shares the screen with the words — the
 * one size every section illustration on the site takes on a phone — and full
 * size on a laptop, where it has a column of its own. On a tablet it is not
 * drawn at all, and not fetched either: there it would stand alone above the
 * three columns, which reads as an orphan rather than an illustration. The
 * size has to be a number — the object lays its pieces out from it — so the
 * screen is asked its width from code rather than from the stylesheet.
 *
 * It needs a browser to draw itself, so the space it will occupy is reserved
 * first and the object arrives into it. Nothing on the page moves when it does.
 *
 * With "reduce motion" on there is no morph at all: the moon and the clay
 * calendar are simply shown side by side, so both resting states are visible at
 * once and nothing is missing.
 */

/** The object's size in pixels, on a phone and on a laptop. */
const SIZE = { phone: 160, wide: 260 } as const;

const SunCalendarMorph = dynamic(
  () => import("@/components/visuals/stay/SunCalendarMorph").then((m) => m.SunCalendarMorph),
  {
    ssr: false,
    // The same box the object will fill, so the page keeps its shape.
    loading: () => <div aria-hidden="true" className="size-[160px] lg:size-[260px]" />,
  },
);

export function DurationObject() {
  const tablet = useAtLeast("md");
  const wide = useAtLeast("lg");
  // A tablet, and only a tablet: the object's box is hidden by the stylesheet
  // there, and the object itself is not mounted, so nothing is fetched for a
  // drawing nobody sees.
  const leftOut = tablet && !wide;

  return (
    // The marker is there so the browser test can find the object and prove
    // that the scroll — and not a timer — is what changes it.
    <div
      data-duration-object
      className="flex min-h-[160px] justify-center md:hidden lg:flex lg:min-h-[260px] lg:justify-start"
    >
      {leftOut ? null : <SunCalendarMorph driver="scroll" size={wide ? SIZE.wide : SIZE.phone} />}
    </div>
  );
}

export default DurationObject;
