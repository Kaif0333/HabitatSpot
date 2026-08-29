// Template for a registry file. Copy to brand.tsx / svg.tsx / … and fill in.
// Rules for builders:
//  - One file per group. Export exactly `entries`.
//  - Components live in src/components/visuals/<group>/…, are self-contained,
//    and read colours ONLY from the hs tokens (var(--hs-accent) etc.) so they
//    follow data-mode and .dark automatically. Never hard-code a mode colour.
//  - Client-only pieces (Motion, GSAP, R3F, MapLibre) are "use client" and
//    heavy ones are loaded with next/dynamic({ ssr:false }) from the registry.
//  - Respect prefers-reduced-motion (useMode().reducedMotion or the media query).
//  - No text baked into images; no external assets except /assets/* in public.
import type { GalleryEntry } from "@/gallery/types";

export const entries: GalleryEntry[] = [];
