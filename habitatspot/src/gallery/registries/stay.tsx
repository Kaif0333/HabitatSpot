"use client";

// Stay group: visuals for the Stay & Rentals landing page.
// Components live in src/components/visuals/stay/ and read colours only from the hs tokens.
import dynamic from "next/dynamic";
import type { GalleryEntry } from "@/gallery/types";

const SunCalendarMorphDemo = dynamic(() => import("@/components/visuals/stay/SunCalendarMorph"), { ssr: false });

export const entries: GalleryEntry[] = [
  {
    id: "stay-duration-sun-calendar-morph",
    name: "'One night or one year' sun-to-calendar morph",
    group: "stay",
    usedWhere:
      "The duration section of the Stay landing page, next to the 'One night or one year' headline. It tells guests that the same listing can be booked for a night, a month or a whole year.",
    technique:
      "One vector object that reshapes itself: a plump clay-style sun with eight soft bumps becomes a calendar tile with an accent header band and three blank bars, on exactly the same footprint. The outline is redrawn point by point (GSAP MorphSVG) while the amber shading crossfades to a matte tile and the bars slide in one after another. 'Year' adds a fourth bar and a second page peeking out underneath. Shading is drawn with soft gradients from the mode colours, no image files, so it stays crisp at any size and follows the mode and dark theme.",
    size: "m",
    stage: "ground",
    Component: SunCalendarMorphDemo,
    notes:
      "Click Night / Month / Year on the control underneath. The sun breathes very slightly while resting; nothing else loops. With reduced motion turned on the shapes swap instantly. Switch mode above to see the sun turn earth-green (Buy) or blue (Jobs) since it always uses the current accent.",
  },
];
