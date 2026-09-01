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
      "Home page hero, the About section, the page-load overlay, and inside every Spot scene (404, empty states, onboarding, empty chat, success, offline). Also rendered to PNG for share images and emails.",
    technique:
      "Spot is the logo pin spun into a plump clay body, drawn live in 3D in the browser. Cream matte clay, a small round window pressed into the front that glows in the mode's second colour (the only mode tint on Spot), two dark eyes and no mouth. It breathes slowly, blinks every few seconds, and its eyes and head turn to follow your cursor. Five expressions change only the eyes and the tilt of the head. If a device cannot show 3D, a flat drawing of the same Spot appears instead, so nothing ever breaks.",
    size: "l",
    stage: "ground",
    Component: SpotMascotDemo,
    notes:
      "Switch modes: only the window glow changes. Switch to dark: the lighting adapts, the clay stays cream. Try each expression; 'Happy' curves the eyes into smiles, warms the window and gives one soft bounce; 'Oops' widens the eyes with a soft tilt, 'Thinking' shows three thought dots above the head. With reduced motion on, Spot holds still and stops following the cursor.",
  },
];
