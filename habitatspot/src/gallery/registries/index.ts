import type { GalleryEntry } from "@/gallery/types";
import { entries as brand } from "./brand";
import { entries as svg } from "./svg";
import { entries as spot } from "./spot";
import { entries as three } from "./three";
import { entries as maps } from "./maps";
import { entries as jobs } from "./jobs";
import { entries as stay } from "./stay";
import { entries as buy } from "./buy";

/** Order = the order the founder reviews them. */
export const allEntries: GalleryEntry[] = [...brand, ...svg, ...spot, ...three, ...maps, ...stay, ...buy, ...jobs];

export const groupLabels: Record<GalleryEntry["group"], string> = {
  brand: "Brand, glass & controls",
  svg: "Icons, badges & illustrations",
  spot: "Spot mascot & scenes",
  three: "3D objects & backdrops",
  maps: "Maps",
  jobs: "Jobs-mode pieces",
  stay: "Stay-mode pieces",
  buy: "Buy-mode pieces",
};
