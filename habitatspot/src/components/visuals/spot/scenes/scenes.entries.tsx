"use client";

import dynamic from "next/dynamic";
import type { GalleryEntry } from "@/gallery/types";

const SpotScenesDemo = dynamic(() => import("./SpotScenesDemo"), { ssr: false });

export const sceneEntries: GalleryEntry[] = [
  {
    id: "shared-spot-scenes",
    name: "Spot scenes (404, empty states, welcome, success, offline)",
    group: "spot",
    usedWhere:
      "The 404 page; search with zero results; empty inbox and empty notifications; the welcome panel after sign-up; 'enquiry sent' / 'offer accepted' confirmations; and the offline or maintenance page. Same scenes in all three modes, re-tinted by the mode colour.",
    technique:
      "Each scene is Spot with a matching mood (oops, thinking, idle, sleepy, happy) next to one small clay prop drawn in code: a tipped stake with pebbles, a ring of the mode's icons, chat bubbles, a bell, a doorway arch, a tick disc, a dimmed window. Headline, one line of copy and an optional button are real text, so they can be changed per page. On open, the picture, headline, copy and button fade in and rise 8px one after another; with reduced motion they simply appear.",
    size: "xl",
    stage: "ground",
    Component: SpotScenesDemo,
    notes:
      "Switch mode: the stake, tick and arch re-tint, and the 'no results' ring swaps to that mode's icons. On a phone the picture stacks above the text. Copy shown here is the default; each page can pass its own.",
  },
];
