import type { GalleryEntry } from "@/gallery/types";
import { mascotEntries } from "@/components/visuals/spot/mascot.entries";
import { sceneEntries } from "@/components/visuals/spot/scenes/scenes.entries";

/** Spot mascot first, then the card holding all eight scenes that use him. */
export const entries: GalleryEntry[] = [...mascotEntries, ...sceneEntries];
