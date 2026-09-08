import dynamic from "next/dynamic";
import type { GalleryEntry } from "@/gallery/types";

// 3D (WebGL) piece: client-only, loaded on demand.
const SpotMascotDemo = dynamic(() => import("@/components/visuals/spot/SpotMascotDemo").then((m) => m.SpotMascotDemo), {
  ssr: false,
});

export const mascotEntries: GalleryEntry[] = [
  {
    id: "shared-spot-mascot-system",
    name: "Spot, the mascot",
    group: "spot",
    usedWhere:
      "Home page hero, the About section, the page-load overlay, and inside every Spot scene (404, empty states, onboarding, empty chat, success, offline). He also stands in the share-image and email composer, where he holds still.",
    technique:
      "Spot is the logo pin spun into a plump clay body, drawn live in 3D in the browser: a cream matte sphere that is 60% of his height, tapering to a blunt pin tip, with a small round window pressed into a shallow dent in the front, two dark eyes and no mouth. The window glows in the mode's second colour — the only mode tint anywhere on him — and it glows at exactly the same strength in every mood and at every point of his breath, so he never reads as a lamp. He breathes on a four-second cycle, blinks every four to seven seconds, and his eyes and head turn to follow your cursor. Six expressions (neutral, happy, curious, thinking, sleepy, oops) change only the eyes, the tilt of the head and, for happy, one soft bounce. A flat drawing of the same Spot, cut from the same outline, stands in wherever 3D cannot or should not run, so nothing ever breaks.",
    size: "l",
    stage: "ground",
    Component: SpotMascotDemo,
    notes:
      "Switch modes: only the window glow changes. Switch to dark: the lighting adapts, the clay stays cream. Try each expression; 'Happy' curves the eyes into smiles and gives one soft bounce, 'Oops' widens the eyes with a tilt, 'Thinking' shows three thought dots above the head. With reduced motion on — or on a device with no 3D — the flat twin takes over, holds still and stops following the cursor; the small figure beside him is that same flat drawing at 96 px.",
  },
];
