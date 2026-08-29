import type { GalleryEntry } from "@/gallery/types";
import { mascotEntries } from "@/components/visuals/spot/mascot.entries";
import { sceneEntries } from "@/components/visuals/spot/scenes/scenes.entries";

/** Spot mascot first, then the seven scenes that use it. */
export const entries: GalleryEntry[] = [...mascotEntries, ...sceneEntries];
