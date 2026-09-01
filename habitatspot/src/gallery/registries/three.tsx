"use client";

// 3D objects & backdrops: the few things that need WebGL or full-bleed media.
// Components live in src/components/visuals/three/. They read colours ONLY from the hs
// tokens (re-read at runtime for WebGL), so they follow <html data-mode> and .dark.
import dynamic from "next/dynamic";
import type { GalleryEntry } from "@/gallery/types";

const DeedCard3DDemo = dynamic(() => import("@/components/visuals/three/DeedCard3D"), { ssr: false });
const RootTriptychDemo = dynamic(() => import("@/components/visuals/three/RootTriptych"), { ssr: false });

export const entries: GalleryEntry[] = [
  {
    id: "buy-deed-card-3d",
    name: "Deed card (3D)",
    group: "three",
    usedWhere:
      "Buy mode, the 'Price per sq ft, honestly' section: the hero object next to the honest price breakdown. Also the empty-state object on a plot page that has no photos yet.",
    technique:
      "A real 3D card (React Three Fiber) in matte paper-clay: cream, rough, no shine. Its front is painted at runtime from the tokens: a thin accent rule, two blank raised bars in the mode's second neutral, and a round embossed seal in the mode's second accent carrying the HabitatSpot pin; the back has one bar and a smaller seal. It bobs on a 4-second loop, leans up to 12 degrees toward the mouse, and a click or tap flips it over on a spring. One soft key light above-left, a cool rim from lower-left, and a soft contact shadow underneath. If the browser has no WebGL it becomes a flat CSS card with the same artwork.",
    size: "l",
    stage: "ground",
    Component: DeedCard3DDemo,
    notes:
      "Move the mouse across it to see the lean, click to flip. Switch Buy / Stay / Jobs above and the seal and rule re-tint; switch to dark and the card stays cream on purpose (it is a physical object) while the room light around it dims. Under reduced motion it sits still at a slight angle and the flip is instant.",
  },
  {
    id: "shared-root-triptych",
    name: "Root triptych and mode-switch backdrop",
    group: "three",
    usedWhere:
      "The home page '/': the three tall panels a visitor picks from (Stay, Buy, Jobs). The backdrop version sits behind every hero and crossfades when the liquid-glass toggle changes the mode.",
    technique:
      "Three panels side by side, each showing its mode's hero media with the mode's colour temperature laid over it as a soft tint. The seams are not lines: each panel's light fades into the next over 48 px. Hovering or focusing a panel grows it from 1 to 1.35 on a spring while its tint deepens; the clay icon, the mode name and its tagline are real text at the bottom-left. Clicking goes to /stay, /buy or /jobs and applies the mode. Arrow keys move between panels. On phones the panels stack, each a third of the screen tall. The backdrop below keeps all three images stacked and fades the new one in over the old one in 600 ms, so the page never blinks to a flat colour mid-switch.",
    size: "xl",
    stage: "contrast",
    Component: RootTriptychDemo,
    notes:
      "Only Stay has a real still today. Buy and Jobs show a tinted placeholder with a 'Video loop slot' label; the hero video loops replace them without any code change. Try hovering each panel, tabbing through them with arrow keys, then use the small Stay / Buy / Jobs switch under the panels to watch the backdrop crossfade (and the whole gallery re-tint with it).",
  },
];
