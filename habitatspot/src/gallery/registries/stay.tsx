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
      "One vector object that reshapes itself. Its outline doubles as a clipping shape, so everything inside — the shading, the rim light, the header band, the bars, the dots — is revealed or hidden through the same silhouette. Night is a plump clay crescent moon lit from the upper-left: a pale cream-amber highlight on the outer limb, the mode's second accent through the middle, a deeper shadow toward the lower tip, a hair of light along the upper-left rim and a faint darker edge along the inner curve. Five tiny stars, two soft four-point sparkles and three dots, rest in its hollow and drift above-right. Month is a calendar tile on exactly the same footprint: a peach header band (the mode's second accent) over an ivory clay body, with three raised blank bars — and once the shape has settled the approved clay calendar picture fades in on top, so the state the object rests on is the real render and only the journey between states is vector. Year is clearly different again: two extra pages fan out behind the tile (tilted left and right) and the header grows taller with a row of twelve small dots, one per month. The outline is redrawn point by point (GSAP MorphSVG) while the amber shading crossfades to the matte tile and the bars slide in one after another. The vector shading is drawn with soft gradients from the tokens, so it stays crisp at any size; the moon follows the mode and the dark theme, while the calendar's ivory body deliberately does not.",
    size: "m",
    stage: "ground",
    Component: SunCalendarMorphDemo,
    notes:
      "In the gallery a Night / Month / Year control underneath drives the object; on the Stay page the reader's own scrolling does, scrubbed over about 600 px on a desktop and played through once on a phone when half the object has come on screen. While resting on Night the moon breathes very slightly and the stars twinkle very slowly, each on its own three-to-five-second cycle; nothing else loops. Switch mode above to see the moon turn earth-green (Buy) or blue (Jobs), since it always uses the live accent, while the calendar body stays the same ivory clay in every mode and theme and only its header band follows the mode. With reduced motion turned on there is no morph and no control at all: the moon and the clay calendar simply sit side by side, so both resting states are visible at once.",
  },
];
