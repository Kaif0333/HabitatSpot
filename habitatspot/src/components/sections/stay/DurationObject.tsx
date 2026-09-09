"use client";

import dynamic from "next/dynamic";

/**
 * The moon-to-calendar object, brought in only in the browser.
 *
 * Plain English: this is the approved gallery visual, unchanged — one vector
 * object that reshapes itself from a clay crescent moon (a night) into a
 * calendar tile (a month) and then into a fanned stack of pages with twelve
 * month dots (a year). On this page the reader's own scrolling drives it: the
 * object is held in place beside the words while it changes, and it settles on
 * the year and stays there.
 *
 * It needs a browser to draw itself, so the space it will occupy is reserved
 * first and the object arrives into it. Nothing on the page moves when it does.
 *
 * With "reduce motion" on there is no morph at all: the moon and the clay
 * calendar are simply shown side by side, so both resting states are visible at
 * once and nothing is missing.
 */

const SunCalendarMorph = dynamic(
  () => import("@/components/visuals/stay/SunCalendarMorph").then((m) => m.SunCalendarMorph),
  {
    ssr: false,
    loading: () => <div aria-hidden="true" className="h-[260px] w-full" />,
  },
);

export function DurationObject() {
  return (
    <div className="flex min-h-[260px] items-center justify-center">
      <SunCalendarMorph driver="scroll" size={260} />
    </div>
  );
}

export default DurationObject;
