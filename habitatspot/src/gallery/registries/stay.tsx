"use client";

// Stay group: visuals for the Stay & Rentals landing page.
// Components live in src/components/visuals/stay/ and read colours only from the hs tokens.
import dynamic from "next/dynamic";
import type { GalleryEntry } from "@/gallery/types";

const SunCalendarMorphDemo = dynamic(() => import("@/components/visuals/stay/SunCalendarMorph"), { ssr: false });

export const entries: GalleryEntry[] = [
  {
    id: "stay-duration-sun-calendar-morph",
    name: "'One night or one year' moon-to-calendar morph",
    group: "stay",
    usedWhere:
      "The duration section of the Stay landing page, next to the 'One night or one year' headline. It tells guests that the same listing can be booked for a night, a month or a whole year.",
    technique:
      "One vector object that reshapes itself. Night is a plump clay crescent moon lit from the upper-left: a pale cream-amber highlight on the outer limb, the mode's mid accent through the middle, a deeper shadow toward the lower tip, a hair of light along the upper-left rim and a faint darker edge along the inner curve. Five tiny stars, two soft four-point sparkles and three dots, rest in its hollow and drift above-right. Month is a calendar tile with an accent header band and three blank bars, on exactly the same footprint. Year is clearly different again: two extra pages fan out behind the tile (tilted left and right) and the header grows taller with a row of twelve small dots, one per month. The outline is redrawn point by point (GSAP MorphSVG) while the amber shading crossfades to a matte tile and the bars slide in one after another. Shading is drawn with soft gradients from the mode colours, no image files, so it stays crisp at any size and follows the mode and dark theme.",
    size: "m",
    stage: "ground",
    Component: SunCalendarMorphDemo,
    notes:
      "Click Night / Month / Year on the control underneath. While resting on Night the moon breathes very slightly and the stars twinkle very slowly, each on its own three-to-five-second cycle; nothing else loops. With reduced motion turned on the shapes swap instantly and nothing twinkles. Switch mode above to see the moon turn earth-green (Buy) or blue (Jobs) since it always uses the current accent.",
  },
];
