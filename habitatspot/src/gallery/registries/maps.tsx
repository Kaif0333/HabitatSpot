"use client";

// Maps group: real MapLibre maps restyled to the hs tokens.
// Components live in src/components/visuals/maps/ and are loaded on the client only
// (MapLibre needs a browser canvas), so the rest of the gallery stays light.
import dynamic from "next/dynamic";
import type { GalleryEntry } from "@/gallery/types";

const NeighbourhoodMap = dynamic(() => import("@/components/visuals/maps/NeighbourhoodMap"), { ssr: false });
const PlotOutliner = dynamic(() => import("@/components/visuals/maps/PlotOutliner"), { ssr: false });

export const entries: GalleryEntry[] = [
  {
    id: "stay-nearby-neighbourhood-map",
    name: "Near your campus / near your work (neighbourhood map)",
    group: "maps",
    usedWhere:
      "The 'Near your campus / near your work' section of the Stay landing page, and later the small map preview on each listing page.",
    technique:
      "A real street map (free OpenFreeMap tiles, no API key) recoloured after it loads: water and parks take our soft sage, roads and buildings the warm greys, and every place name is hidden, so it reads as one calm surface rather than a Google-style map. One dot in the mode's accent pulses on an empty junction — no walking-time ring, no listing pins, no walk-time chip. It is a picture, not a control: the map cannot be dragged or zoomed, so the page never gets stuck while scrolling on a phone. It drifts 30 px sideways over 20 seconds and back again, which is the only movement. If the tiles cannot load, the same dot is shown on a soft tinted placeholder instead.",
    size: "l",
    stage: "surface",
    Component: NeighbourhoodMap,
    notes:
      "Switch mode and dark theme: the whole map recolours in place, no reload. With reduced motion the drift and the pulse both stop. The tiny 'i' bottom-right is the required map credit (OpenFreeMap / OpenMapTiles / OpenStreetMap) — it must stay. The map is only built when it comes near the screen and is torn down again when it leaves. Example location is Manipal; the real site centres on the user's campus or workplace.",
  },
  {
    id: "buy-outline-plot-topdown",
    name: "Outline your plot (satellite + self-drawing boundary)",
    group: "maps",
    usedWhere:
      "The 'Outline your plot' feature section on the Buy landing page; the same drawing idea becomes the boundary tool when an owner lists land.",
    technique:
      "Real satellite imagery viewed straight down (no tilt, no rotation), toned slightly toward the Buy palette and held at a zoom where the imagery is never stretched past what the provider actually has. The sample plot is a proper piece of farmland — about 160 m across and 89 m deep, filling 62% of the map width, with one side 3 m longer than the other because real boundaries are never perfect rectangles. On load it draws itself over about 2.4 seconds: four survey stakes pop in one after another while a dashed accent line grows corner to corner; when it closes the line turns solid, a soft fill appears and a '17,030 sq yd' chip springs up at the centre. The area is worked out from the drawn corners, not typed in. 'Redraw' replays the sequence. The line 'Indicative boundary, not a survey' underneath is legally required and must always be shown with this visual.",
    size: "l",
    stage: "surface",
    Component: PlotOutliner,
    notes:
      "Press Redraw to watch the boundary draw again. The corner stakes are stand-ins for the clay survey-stake render and are not draggable yet; hovering one nudges it up to hint at the real tool. You can drag to move the imagery, and the wheel only zooms after you click into the map; press Escape to hand scrolling back to the page. With 'reduce motion' on, the finished boundary shows straight away. The demo draws Esri World Imagery (credited bottom-right) and that endpoint is for this private gallery only — the public Buy page must ship on a keyed provider (see the 5 Sep row in docs/decisions.md). If the imagery cannot load, the boundary is drawn on its own with a note saying so.",
  },
];
