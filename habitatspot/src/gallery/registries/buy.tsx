"use client";

// Buy group: visuals for the Buy & Sell Property pages.
// Components live in src/components/visuals/buy/ and read colours only from the hs tokens.
import dynamic from "next/dynamic";
import type { GalleryEntry } from "@/gallery/types";

const ComparePlotSlabsDemo = dynamic(() => import("@/components/visuals/buy/ComparePlotSlabs"), { ssr: false });

export const entries: GalleryEntry[] = [
  {
    id: "buy-compare-plots-slabs",
    name: "Compare plots side by side (3D slabs)",
    group: "buy",
    usedWhere:
      "The 'Compare plots side by side' section of the Buy landing page, and later the compare view where a buyer lines up up to three shortlisted plots.",
    technique:
      "Three flat slabs of land drawn with real 3D perspective in the browser (no images), all seen from the same camera angle. Each slab's size follows the true plot area, so a plot with four times the land is drawn twice as wide. The top face uses the mode's soft accent, the front edge is a touch darker, tiny trees hint at scale and a survey stake marks the largest plot. Names and areas are real text underneath. Hovering or tabbing to a slab lifts it 6px and darkens its label; the sq ft / sq m switch fades the numbers out and in.",
    size: "l",
    stage: "ground",
    Component: ComparePlotSlabsDemo,
    notes:
      "Hover each slab, then press Tab to move between them with the keyboard. Flip the unit control to see the numbers crossfade. Nothing follows the mouse and there is no glow; the slabs sit still on a soft contact shadow. The numbers shown are demo data.",
  },
];
