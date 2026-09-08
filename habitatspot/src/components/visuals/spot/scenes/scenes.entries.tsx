"use client";

import dynamic from "next/dynamic";
import type { GalleryEntry } from "@/gallery/types";

const SpotScenesDemo = dynamic(() => import("./SpotScenesDemo"), { ssr: false });

export const sceneEntries: GalleryEntry[] = [
  {
    id: "shared-spot-scenes",
    name: "Spot scenes (404, empty states, welcome, chat, success, offline)",
    group: "spot",
    usedWhere:
      "Eight moments: the 404 page; search with zero results; an empty inbox; no notifications; the welcome panel after sign-up; a chat that has no messages yet; 'enquiry sent' and 'offer accepted' confirmations; and the offline or maintenance page. The same eight scenes serve all three modes, re-tinted by the mode colour.",
    technique:
      "Each scene is Spot in a matching mood beside one small clay prop drawn in code. 404: a tipped stake with pebbles, and Spot's 'oops' face. No results: a single plain clay disc — deliberately not a magnifying glass and not a ring of icons — with 'curious'. Empty inbox: the clay chat bubble on a floor, with 'thinking'. No notifications: a folded blanket and a tipped bell, with 'sleepy'. Welcome: a doorway arch and three tiles, with 'happy'. Chat before the first message: the same chat bubble, with 'happy'. Sent or accepted: a tick tile, with 'happy'. Offline: a dimmed window under a soft wash, with 'sleepy'. Spot is drawn at 35% of the picture's height, so the prop always has room to stand beside him. Headline, one line of copy and an optional button are real text, so any page can pass its own words. On open the picture, headline, copy and button fade in and rise 8 px one after another; with reduced motion they simply appear.",
    size: "xl",
    stage: "ground",
    Component: SpotScenesDemo,
    notes:
      "Switch mode: the stake, the tick, the arch and the bell's accent re-tint, while the clay itself stays one cream in every mode. The picture is a wide 3:2 above the text on a phone and a tall 4:5 beside the text from tablet width up. Copy shown here is the default for each state; each page can replace it.",
  },
];
