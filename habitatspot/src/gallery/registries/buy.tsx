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
      "Three slabs of land drawn in the browser (no images), all from one fixed camera angle so they line up on a common ground line. Each slab's width and depth follow the true plot area, so a plot with four times the land is drawn exactly twice as wide and twice as deep. The top face is a soft earth tone from the mode's accent, the front edge is darker and the left edge lighter so it reads as a real block, with a faint dashed boundary line inside. One, two or three small trees give a sense of scale; the largest plot also has a survey stake and a strip of road along its front. Names and areas are real text underneath. Hovering or tabbing to a slab lifts it 6px and darkens its label; the sq ft / sq m switch fades the numbers out and in.",
    size: "l",
    stage: "ground",
    Component: ComparePlotSlabsDemo,
    notes:
      "Hover each slab, then press Tab to move between them with the keyboard. Flip the unit control to see the numbers crossfade. Nothing follows the mouse and there is no glow; the slabs sit still on a soft contact shadow. The numbers shown are demo data.",
  },
];
