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
      "A real 3D card (React Three Fiber) in matte paper-clay: cream, rough, no shine. It is portrait like a paper title deed, 1 wide by 1.5 tall with rounded corners and a bevelled edge, standing in a 4:5 frame. The front carries the approved deed artwork, a 2:3 picture printed onto the face at the card's own proportions. The back is painted at runtime: a fixed Buy-green inset border and head rule, and an embossed terracotta seal with an eight-pointed star pressed into it — and its three blank bars are real raised slabs of geometry rather than paint, so the rim light finds their edges. The pointer turns it: sliding right across the card is a half-turn one way, sliding left a half-turn the other, so the back comes round without a click, over a small up-and-down lean and a two-degree sway on a six-second cycle so the object breathes. Touch has no hover, so there the card turns itself slowly, one revolution in thirty-six seconds. Click, Enter or Space turns it over on a spring, and past a quarter turn the honest price breakdown appears on the back as real text, not a picture. One soft key light above-left, a cool rim from lower-left, fill light borrowed from the page's own ground colours, and a real contact shadow underneath that turns with the card instead of a painted-on blur. WebGL only starts once the card is near the viewport; if the browser has no WebGL at all it becomes a flat CSS card with the painted artwork.",
    size: "l",
    stage: "ground",
    Component: DeedCard3DDemo,
    notes:
      "Move the pointer slowly from one edge to the other to turn it right round; click, or press Enter or Space, to flip it in one go. Switch Buy / Stay / Jobs above and the card itself does not change colour — it is a Buy object and keeps its own cream, green and terracotta — but the light it sits in follows the mode, and in dark theme the room dims while the card stays cream. Under reduced motion it sits still at a slight angle and the price breakdown stands in a panel beside it instead of on the back; a screen reader is read the breakdown either way.",
  },
  {
    id: "shared-root-triptych",
    name: "Root triptych and mode-switch backdrop",
    group: "three",
    usedWhere:
      "The home page '/': the three tall panels a visitor picks from (Stay, Buy, Jobs). The backdrop version sits behind every hero and crossfades when the liquid-glass toggle changes the mode.",
    technique:
      "Three panels side by side, each showing its mode's approved hero still with the mode's colour temperature laid over it as a soft tint. Every panel windows into the same tall 1 : 2.4 slice of its picture, so the composition is identical on a laptop and on a wide screen. The seams are not lines: each panel's light fades into the next over 48 px. Hovering or focusing a panel grows it from 1 to 1.35 on a spring while its tint deepens; the clay icon, the mode name and its tagline are real text at the bottom-left, never baked into the picture. Clicking applies the mode and grows that panel out to full bleed in 300 ms while the other two fade away, and the still keeps its identity across into /stay, /buy or /jobs, so the same picture simply becomes the page's backdrop rather than a second one loading. Arrow keys, Home and End move between panels. Under 768 px the panels stack, each a third of the screen tall, and switch to the upright 9:16 chooser stills. The backdrop below holds only two pictures at a time — the mode showing now and the one it replaced — and fades the new one in over the old in 300 ms, so the page never blinks to a flat colour mid-switch.",
    size: "xl",
    stage: "contrast",
    Component: RootTriptychDemo,
    notes:
      "All three panels are real approved stills today: Stay, Buy and Jobs. Nothing here is a placeholder any more. The hero loops are not switched on yet — turning one on is a single line of media per mode, and the panel then plays it through the house video pipeline with the same still as its poster, paused while off screen and left as the still entirely under reduced motion. Try hovering each panel, tabbing in and walking across with the arrow keys, then clicking one to watch it take the whole frame. The small Stay / Buy / Jobs switch under the panels shows the backdrop crossfade (and the whole gallery re-tints with it).",
  },
];
