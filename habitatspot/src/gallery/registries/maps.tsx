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
      "A real street map (free OpenFreeMap tiles, no API key) recoloured after it loads so water, parks, roads and labels all use our own warm greys and the mode's ink — it reads as one calm surface rather than a Google-style map. The campus gate gets a labelled pin; three smaller pins mark listings nearby. On load a walking-time circle grows out from the gate to about 900 m, then a '9 min walk' chip springs in on its edge. You can drag the map; the mouse wheel only zooms after you click into the map, so the page never gets stuck while scrolling. If the tiles cannot load (offline), the same pins and circle are shown on a soft tinted placeholder instead.",
    size: "l",
    stage: "surface",
    Component: NeighbourhoodMap,
    notes:
      "Switch mode and dark theme: the whole map recolours in place, no reload. Click the map, then scroll to zoom; press Escape to hand scrolling back to the page. The tiny 'i' bottom-right is the required map credit (OpenFreeMap / OpenMapTiles / OpenStreetMap) — it must stay. Example location is Manipal; the real site centres on the user's campus or workplace.",
  },
  {
    id: "buy-outline-plot-topdown",
    name: "Outline your plot (satellite + self-drawing boundary)",
    group: "maps",
    usedWhere:
      "The 'Outline your plot' feature section on the Buy landing page; the same drawing idea becomes the boundary tool when an owner lists land.",
    technique:
      "Real satellite imagery viewed straight down (no tilt, no rotation), toned slightly toward the Buy palette. On load a plot boundary draws itself over about 2.4 seconds: four small clay corner discs pop in one after another while a dashed accent line grows corner to corner; when it closes the line turns solid, a soft fill appears and a '1,240 sq yd' chip springs up at the centre. 'Redraw' replays the sequence. The line 'Indicative boundary, not a survey' underneath is legally required and must always be shown with this visual. The demo uses Esri World Imagery tiles (credited bottom-right); production will switch to Google's satellite tiles with our own key.",
    size: "l",
    stage: "surface",
    Component: PlotOutliner,
    notes:
      "Press Redraw to watch the boundary draw again. Hover a corner disc: it nudges up to hint it will be draggable in the real tool. Drag to move the imagery; wheel-zoom only works after clicking in. With 'reduce motion' on, the finished boundary shows straight away. The area is computed from the drawn corners (a 43 m × 24 m plot near Nashik), not typed in.",
  },
];
