import type { ComponentType } from "react";

/**
 * One entry per code-built visual from the Blueprint.
 * Builders export `entries: GalleryEntry[]` from their registry file;
 * `src/gallery/registries/index.ts` collects them.
 */
export type GalleryGroup = "brand" | "svg" | "spot" | "three" | "maps" | "jobs" | "stay" | "buy";

export type GalleryEntry = {
  /** Blueprint asset id, e.g. "shared-glass-toggle" */
  id: string;
  /** Short human name */
  name: string;
  group: GalleryGroup;
  /** Where it is used on the site (plain English) */
  usedWhere: string;
  /** How it is built + how it reacts (plain English, 1–3 sentences) */
  technique: string;
  /** Preferred stage size in the gallery */
  size?: "s" | "m" | "l" | "xl";
  /** Suggested stage background: ground (default) | surface | video-like dark */
  stage?: "ground" | "surface" | "contrast";
  /** The visual itself. Must be self-contained and respond to data-mode + .dark on <html>. */
  Component: ComponentType<{ demo?: boolean }>;
  /** Optional notes for the founder (what to look at) */
  notes?: string;
};
