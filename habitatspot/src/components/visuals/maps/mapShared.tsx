"use client";

import { useEffect, useState } from "react";
import { getWorkerUrl, setWorkerUrl } from "maplibre-gl";

/**
 * MapLibre parses vector tiles in a module Web Worker that it normally spawns
 * with `new URL("./maplibre-gl-worker.mjs", import.meta.url)`. Turbopack does not
 * resolve that, the worker dies on start and no vector tile ever loads. The two
 * worker files are copied verbatim to public/vendor/maplibre (see README there)
 * and MapLibre is pointed at them once, on the client.
 */
export const MAPLIBRE_WORKER_URL = "/vendor/maplibre/maplibre-gl-worker.mjs";
if (typeof window !== "undefined" && getWorkerUrl() !== MAPLIBRE_WORKER_URL) setWorkerUrl(MAPLIBRE_WORKER_URL);

/**
 * Shared pieces for the MapLibre visuals.
 * MapLibre paints with real colour strings (no CSS variables), so we read the
 * hs tokens off <html> at runtime and re-read them whenever the mode or theme
 * changes. Everything else here is small geometry + chrome helpers.
 */

export type MapTokens = {
  accent: string;
  accent2: string;
  accentSoft: string;
  ground: string;
  ground2: string;
  surface: string;
  ink: string;
  ink2: string;
  muted: string;
  line: string;
  charcoal: string;
  cream: string;
  /** Water, waterways, parks and landcover — one sage in every mode. */
  sage: string;
  isDark: boolean;
};

const FALLBACK: MapTokens = {
  accent: "#e76f51",
  accent2: "#f4a261",
  accentSoft: "#fbe9e2",
  ground: "#faf6f0",
  ground2: "#efe6da",
  surface: "#ffffff",
  ink: "#1b1a17",
  ink2: "#4a463f",
  muted: "#6f6a60",
  line: "#e6dfd4",
  charcoal: "#1b1a17",
  cream: "#f5f5f3",
  sage: "#9db39a",
  isDark: false,
};

export function readMapTokens(): MapTokens {
  if (typeof document === "undefined") return FALLBACK;
  const cs = getComputedStyle(document.documentElement);
  const read = (name: string, fb: string) => cs.getPropertyValue(name).trim() || fb;
  return {
    accent: read("--hs-accent", FALLBACK.accent),
    accent2: read("--hs-accent-2", FALLBACK.accent2),
    accentSoft: read("--hs-accent-soft", FALLBACK.accentSoft),
    ground: read("--hs-ground", FALLBACK.ground),
    ground2: read("--hs-ground-2", FALLBACK.ground2),
    surface: read("--hs-surface", FALLBACK.surface),
    ink: read("--hs-ink", FALLBACK.ink),
    ink2: read("--hs-ink-2", FALLBACK.ink2),
    muted: read("--hs-muted", FALLBACK.muted),
    line: read("--hs-line", FALLBACK.line),
    charcoal: read("--hs-charcoal", FALLBACK.charcoal),
    cream: read("--hs-cream", FALLBACK.cream),
    sage: read("--hs-sage", FALLBACK.sage),
    isDark: document.documentElement.classList.contains("dark"),
  };
}

/** Live tokens; updates when <html data-mode> or .dark changes. */
export function useMapTokens(): MapTokens {
  const [tokens, setTokens] = useState<MapTokens>(FALLBACK);
  useEffect(() => {
    const update = () => setTokens(readMapTokens());
    update();
    const observer = new MutationObserver(update);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-mode", "class", "style"] });
    return () => observer.disconnect();
  }, []);
  return tokens;
}

/* ---------- colour maths (MapLibre needs plain hex/rgba) ---------- */

function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace("#", "");
  const full = h.length === 3 ? h.split("").map((c) => c + c).join("") : h;
  const n = parseInt(full, 16);
  if (Number.isNaN(n) || full.length !== 6) return [0, 0, 0];
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** Mix two hex colours: t = 0 → a, t = 1 → b. */
export function mix(a: string, b: string, t: number): string {
  const [r1, g1, b1] = hexToRgb(a);
  const [r2, g2, b2] = hexToRgb(b);
  const c = (x: number, y: number) => Math.round(x + (y - x) * t);
  return `rgb(${c(r1, r2)}, ${c(g1, g2)}, ${c(b1, b2)})`;
}

export function withAlpha(hex: string, alpha: number): string {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/* ---------- geometry ---------- */

export type LngLat = [number, number];

const EARTH_R = 6378137;

/** Point at `distance` metres and `bearing` degrees from `origin`. */
export function destination(origin: LngLat, distance: number, bearing: number): LngLat {
  const [lng, lat] = origin;
  const dLat = (distance * Math.cos((bearing * Math.PI) / 180)) / EARTH_R;
  const dLng = (distance * Math.sin((bearing * Math.PI) / 180)) / (EARTH_R * Math.cos((lat * Math.PI) / 180));
  return [lng + (dLng * 180) / Math.PI, lat + (dLat * 180) / Math.PI];
}

/** Local flat projection used by the offline placeholders: metres east/north of `center`. */
export function localOffset(center: LngLat, p: LngLat): { east: number; north: number } {
  const lat0 = (center[1] * Math.PI) / 180;
  const east = ((p[0] - center[0]) * Math.PI / 180) * EARTH_R * Math.cos(lat0);
  const north = ((p[1] - center[1]) * Math.PI / 180) * EARTH_R;
  return { east, north };
}

/**
 * Web-Mercator metres per CSS pixel at a latitude and zoom.
 *
 * MapLibre's zoom is defined against a **512 px** world tile, not the 256 px
 * one most Web-Mercator tables assume, so the constant is the equatorial
 * circumference over 512 (40075016.686 / 512), i.e. half the familiar
 * 156543.034. Using the 256 px figure drew the offline / no-WebGL boundary at
 * twice its true size.
 */
export function metresPerPixel(lat: number, zoom: number): number {
  return (78271.516964 * Math.cos((lat * Math.PI) / 180)) / Math.pow(2, zoom);
}

/** Shoelace area in square metres of a ring of lng/lat points (small areas). */
export function ringAreaSqm(ring: LngLat[]): number {
  if (ring.length < 3) return 0;
  const c = ring[0];
  const pts = ring.map((p) => localOffset(c, p));
  let sum = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    sum += a.east * b.north - b.east * a.north;
  }
  return Math.abs(sum) / 2;
}

export function centroid(ring: LngLat[]): LngLat {
  const n = ring.length;
  return [ring.reduce((s, p) => s + p[0], 0) / n, ring.reduce((s, p) => s + p[1], 0) / n];
}

/* ---------- chrome ---------- */

/** Fine monochrome noise as a data URI (tiny, no request). */
export const NOISE_URI =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 0.5 0 0 0 0 0.5 0 0 0 0 0.5 0 0 0 0.6 0'/%3E%3C/filter%3E%3Crect width='160' height='160' filter='url(%23n)'/%3E%3C/svg%3E\")";

const MAP_STYLES = `
.hs-map{position:relative;isolation:isolate;border-radius:var(--hs-radius-card);overflow:hidden;background:var(--hs-ground-2);
  box-shadow:inset 0 0 0 1px var(--hs-line)}
.hs-map .maplibregl-map{position:absolute;inset:0;font-family:var(--font-geist-sans),system-ui,sans-serif}
.hs-map .maplibregl-canvas{outline:none;border-radius:inherit}
.hs-map .maplibregl-canvas-container.maplibregl-interactive{cursor:grab}
.hs-map .maplibregl-canvas-container.maplibregl-interactive:active{cursor:grabbing}
.hs-map::after{content:"";position:absolute;inset:0;pointer-events:none;border-radius:inherit;
  box-shadow:inset 0 0 0 1px var(--hs-line);transition:box-shadow var(--hs-dur-fast) var(--hs-ease-out)}
.hs-map:focus-within::after{box-shadow:inset 0 0 0 2px var(--hs-accent-2)}
/* Opt-in edge fade: the map dissolves into the page ground it sits on. A soft
   dissolve into --hs-ground in both themes, never a photographic vignette, so
   the middle of the frame is left untouched. */
.hs-map--fade::after{background:radial-gradient(128% 118% at 50% 50%,transparent 52%,
  color-mix(in oklab,var(--hs-ground) 55%,transparent) 80%,var(--hs-ground) 100%)}
/* Markers sit above the grade and vignette layers: a colour grade belongs on the
   tiles, not on the things we drew on top of them. */
.hs-map .maplibregl-marker{will-change:transform;z-index:3}
/* A dot dropped on a map marks a place; it is not a control, so no hover, no cursor.
   HereDot paints itself in --hs-here (cobalt, the you-are-here marker everywhere
   else). The neighbourhood card locks this one dot to the mode accent instead, so
   the token is re-pointed for this subtree only — same dot, one source, no new hex. */
.hs-map-dot{pointer-events:none;--hs-here:var(--hs-accent)}
/* The app's own reduced-motion toggle, on top of the OS setting in MapPins. */
.hs-map [data-hs-still="true"] .hs-pin-ring{animation:none;opacity:.22;transform:scale(.85)}
.hs-map-credit{position:absolute;right:10px;bottom:10px;z-index:4;display:flex;align-items:center;justify-content:flex-end;gap:6px}
.hs-map-credit>span{max-width:0;overflow:hidden;white-space:nowrap;opacity:0;font-size:10px;line-height:1.2;letter-spacing:.01em;color:var(--hs-muted);
  background:color-mix(in oklab,var(--hs-surface) 90%,transparent);border-radius:999px;padding:4px 0;
  transition:max-width var(--hs-dur-base) var(--hs-ease-out),opacity var(--hs-dur-base) var(--hs-ease-out),padding var(--hs-dur-base) var(--hs-ease-out)}
.hs-map-credit[data-open="true"]>span,.hs-map-credit:hover>span,.hs-map-credit:focus-within>span{max-width:420px;opacity:1;padding:4px 10px}
.hs-map-credit>button{display:grid;place-items:center;width:22px;height:22px;border:0;border-radius:999px;cursor:pointer;padding:0;
  color:var(--hs-muted);background:color-mix(in oklab,var(--hs-surface) 90%,transparent);box-shadow:0 1px 2px rgba(27,26,23,.06)}
.hs-map-credit>button:focus-visible{outline:2px solid var(--hs-accent-2);outline-offset:2px}
@media (prefers-reduced-motion:reduce){.hs-map::after,.hs-map-credit>span{transition:none}}
`;

/** One shared stylesheet for the map chrome (credit, focus ring, canvas radius). */
export function MapChromeStyles() {
  return <style href="hs-map-chrome" precedence="default">{MAP_STYLES}</style>;
}

/**
 * Compact map credit. Tile providers require their attribution to be shown;
 * this is the required text behind a small "i" that opens on hover, focus or tap.
 */
export function MapCredit({ text }: { text: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="hs-map-credit" data-open={open}>
      <span id="hs-map-credit-text">{text}</span>
      <button
        type="button"
        aria-label="Map credits"
        aria-expanded={open}
        aria-controls="hs-map-credit-text"
        onClick={() => setOpen((o) => !o)}
      >
        <svg viewBox="0 0 20 20" width="14" height="14" fill="currentColor" aria-hidden="true">
          <path d="M10 3a7 7 0 1 0 0 14 7 7 0 0 0 0-14m0 1.4a5.6 5.6 0 1 1 0 11.2 5.6 5.6 0 0 1 0-11.2M9.1 6.6a.9.9 0 1 0 1.8 0 .9.9 0 0 0-1.8 0m.15 2.6v4.2h1.5V9.2z" />
        </svg>
      </button>
    </div>
  );
}

/**
 * Soft mode-tinted placeholder used while tiles load and when the network is away:
 * ground-2 gradient, fine noise, one faint horizon line. Never a stock image.
 */
export function MapPlaceholder({ horizon = 0.58 }: { horizon?: number }) {
  return (
    <div aria-hidden="true" className="absolute inset-0 pointer-events-none">
      <div
        className="absolute inset-0"
        style={{
          background:
            "linear-gradient(180deg, color-mix(in oklab, var(--hs-ground-2) 70%, var(--hs-ground)) 0%, var(--hs-ground-2) 55%, color-mix(in oklab, var(--hs-ground-2) 82%, var(--hs-accent-soft)) 100%)",
        }}
      />
      <div className="absolute inset-0 opacity-[0.07] mix-blend-multiply dark:opacity-[0.12]" style={{ backgroundImage: NOISE_URI }} />
      <div className="absolute left-0 right-0 h-px" style={{ top: `${horizon * 100}%`, background: "var(--hs-line)" }} />
    </div>
  );
}
