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
      "Three slabs of land built in plain code (no 3D engine), sharing one vanishing point and one camera that sits 15 degrees above the ground, so they line up on a common ground line. Each slab's side follows the square root of the true area, so a plot with four times the land is drawn exactly twice as wide and twice as deep; they stand at 22, 50 and 78 per cent across the strip, smallest to largest. The land keeps its own colours in every mode — an olive top face with terracotta front and side edges — so it reads as earth rather than as the page accent. Small trees give the scale: none on the smallest, one on the middle, two on the largest, and the largest also carries a survey stake and a strip of road with a dashed centre line. Names and areas are real text underneath. Hovering or tabbing to a slab lifts it 6 px; swapping the middle listing springs the footprint to its new size instead of snapping; the sq ft / sq m switch crossfades the numbers; the trees and the stake shift about 3 px as the page scrolls, which is the only parallax.",
    size: "l",
    stage: "ground",
    Component: ComparePlotSlabsDemo,
    notes:
      "The tree and the survey stake are stand-ins drawn in code: the clay tree and stake pictures are not wired in yet, and each one drops into the same box without moving anything else. Hover each slab, then press Tab to move between them with the keyboard. Press 'Swap the middle listing' to watch a plot resize, and flip the unit control to see the numbers crossfade. Nothing follows the mouse and there is no glow; the slabs sit still on a soft contact shadow. The numbers shown are demo data.",
  },
];
