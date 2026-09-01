"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { MapLibreMap, Marker, type ErrorEvent, type GeoJSONSource } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import gsap from "gsap";
import { motion } from "motion/react";
import { useMode } from "@/components/mode/ModeProvider";
import { ListingPin, PinStyles } from "@/components/visuals/svg/MapPins";
import {
  MapChromeStyles,
  MapCredit,
  MapPlaceholder,
  circlePolygon,
  destination,
  localOffset,
  metresPerPixel,
  mix,
  useMapTokens,
  type LngLat,
  type MapTokens,
} from "./mapShared";

/**
 * "Near your campus / near your work" — a real MapLibre map restyled to the
 * hs tokens so it reads as one calm surface. One landmark pin at the campus
 * gate, a walking-time ring that grows on load, three listings nearby.
 *
 * Tiles + style: OpenFreeMap Positron (free, no key). Attribution is required
 * and rendered compact in the corner.
 */

const STYLE_URL = "https://tiles.openfreemap.org/styles/positron";
const ATTRIBUTION = "© OpenFreeMap © OpenMapTiles Data from OpenStreetMap";

// Manipal, Karnataka — the MIT campus gate on the main road.
const CENTER: LngLat = [74.7935, 13.3515];
const ZOOM = 14.3; // at the 920 px design width
const DESIGN_W = 920;
/** Narrower frames zoom out so the ring keeps the same share of the map. */
const zoomFor = (width: number) => ZOOM + Math.log2(Math.min(1, Math.max(width, 240) / DESIGN_W));
const RING_M = 900; // ≈ 9 minutes on foot
const RING_LABEL = "9 min walk";
const CHIP_BEARING = 42;

type Place = { id: string; lngLat: LngLat; label: string; landmark?: boolean };
const PLACES: Place[] = [
  { id: "campus", lngLat: CENTER, label: "Campus gate", landmark: true },
  { id: "l1", lngLat: [74.8003, 13.3538], label: "Single room, 7 min walk" },
  { id: "l2", lngLat: [74.7874, 13.3496], label: "2 BHK, 8 min walk" },
  { id: "l3", lngLat: [74.7968, 13.3462], label: "Shared flat, 6 min walk" },
];

const SPRING = { type: "spring", stiffness: 400, damping: 30 } as const;

/* ---------- restyle the Positron layers to our tokens ---------- */

function applyTheme(map: MapLibreMap, t: MapTokens) {
  const style = map.getStyle();
  if (!style?.layers) return;
  const water = mix(t.ground2, t.line, 0.45);
  const green = mix(t.ground, t.ground2, 0.5);
  const roadInner = t.surface;
  const roadEdge = t.line;
  const minor = mix(t.line, t.ground, 0.35);
  type PaintProp = Parameters<MapLibreMap["setPaintProperty"]>[1];
  type PaintValue = Parameters<MapLibreMap["setPaintProperty"]>[2];
  const set = (id: string, prop: PaintProp, value: PaintValue) => {
    try {
      map.setPaintProperty(id, prop, value);
    } catch {
      /* layer may lack this property */
    }
  };
  const hide = (id: string) => {
    try {
      map.setLayoutProperty(id, "visibility", "none");
    } catch {
      /* ignore */
    }
  };

  for (const layer of style.layers) {
    const { id, type } = layer;
    if (type === "background") {
      set(id, "background-color", t.ground);
    } else if (type === "fill") {
      if (id === "water") set(id, "fill-color", water);
      else if (id === "park" || id.startsWith("landcover")) set(id, "fill-color", green);
      else if (id === "building") {
        set(id, "fill-color", mix(t.ground, t.ground2, 0.55));
        set(id, "fill-outline-color", mix(t.ground2, t.line, 0.6));
      } else if (id.startsWith("landuse")) set(id, "fill-color", mix(t.ground, t.ground2, 0.4));
      else set(id, "fill-color", t.ground2);
    } else if (type === "line") {
      if (id.startsWith("boundary")) hide(id);
      else if (id === "waterway") set(id, "line-color", water);
      else if (id.includes("dashline")) set(id, "line-color", t.ground);
      else if (id.startsWith("railway")) set(id, "line-color", roadEdge);
      else if (id.includes("casing") || id.includes("subtle")) set(id, "line-color", roadEdge);
      else if (id.includes("inner")) set(id, "line-color", roadInner);
      else if (id === "highway_minor") set(id, "line-color", minor);
      else if (id === "highway_path") {
        set(id, "line-color", roadEdge);
        set(id, "line-opacity", 0.6);
      } else set(id, "line-color", roadEdge);
    } else if (type === "symbol") {
      if (id.includes("shield") || id === "airport" || id.startsWith("label_country") || id === "label_state") {
        hide(id);
        continue;
      }
      const isPlace = id.startsWith("label_");
      set(id, "text-color", isPlace ? t.ink2 : t.muted);
      set(id, "text-halo-color", t.ground);
      set(id, "text-halo-width", 1.2);
      set(id, "text-halo-blur", 0.4);
    }
  }
}

/* ---------- component ---------- */

export function NeighbourhoodMap({ demo: _demo }: { demo?: boolean }) {
  void _demo;
  const { reducedMotion } = useMode();
  const tokens = useMapTokens();
  const wrapRef = useRef<HTMLDivElement>(null);
  const mapElRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const ringSourceRef = useRef<GeoJSONSource | null>(null);
  const tweenRef = useRef<gsap.core.Tween | null>(null);

  const [status, setStatus] = useState<"loading" | "ready" | "failed">("loading");
  const [els, setEls] = useState<Record<string, HTMLDivElement>>({});
  const [ringDone, setRingDone] = useState(false);
  const [focused, setFocused] = useState(false);
  const [box, setBox] = useState({ w: 0, h: 0 });
  const [active, setActive] = useState(false);

  /* Measure the frame for the offline placeholder. */
  useLayoutEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => {
      const r = entry.contentRect;
      setBox({ w: r.width, h: r.height });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  /* A WebGL map is only alive while its card is near the viewport. */
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setActive(true);
        } else {
          setActive(false);
          setStatus("loading");
          setEls({});
          setRingDone(false);
          setFocused(false);
        }
      },
      { rootMargin: "360px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  /* Create the map while active; tear it down when the card scrolls far away. */
  useEffect(() => {
    const container = mapElRef.current;
    if (!container || !active) return;
    let map: MapLibreMap;
    let cancelled = false;
    let loaded = false;

    try {
      map = new MapLibreMap({
        container,
        style: STYLE_URL,
        center: CENTER,
        zoom: zoomFor(container.clientWidth || DESIGN_W),
        minZoom: 12,
        maxZoom: 17,
        maxPitch: 0,
        attributionControl: false, // rendered by <MapCredit> below with the required text
        scrollZoom: false,
        dragRotate: false,
        pitchWithRotate: false,
        touchPitch: false,
        renderWorldCopies: false,
      });
    } catch {
      // No WebGL: report it after this tick so the effect itself stays pure.
      const t = window.setTimeout(() => setStatus("failed"), 0);
      return () => window.clearTimeout(t);
    }
    map.touchZoomRotate.disableRotation();
    map.keyboard.disableRotation();
    mapRef.current = map;

    const fail = () => {
      if (cancelled || loaded) return;
      setStatus("failed");
    };
    const timer = window.setTimeout(fail, 20000);
    map.on("error", (e: ErrorEvent) => {
      console.warn("[hs-map] neighbourhood:", e.error?.message ?? e.error);
      // A missing glyph range is harmless; a style/tile failure before load is not.
      if (!loaded && !("tile" in e && e.tile)) fail();
    });
    map.on("webglcontextlost", () => console.warn("[hs-map] neighbourhood: WebGL context lost"));

    map.on("load", () => {
      if (cancelled) return;
      loaded = true;
      window.clearTimeout(timer);

      // Walking-time ring: fill + outline, radius animated from 0.
      map.addSource("ring", { type: "geojson", data: circlePolygon(CENTER, 0.01) });
      map.addLayer({
        id: "ring-fill",
        type: "fill",
        source: "ring",
        paint: { "fill-color": "#000", "fill-opacity": 0.12 },
      });
      map.addLayer({
        id: "ring-line",
        type: "line",
        source: "ring",
        paint: { "line-color": "#000", "line-width": 1.5 },
      });
      ringSourceRef.current = map.getSource("ring") as GeoJSONSource;

      // Marker shells: React renders the pins into them through portals.
      const next: Record<string, HTMLDivElement> = {};
      for (const p of PLACES) {
        const el = document.createElement("div");
        new Marker({ element: el, anchor: "bottom" }).setLngLat(p.lngLat).addTo(map);
        next[p.id] = el;
      }
      const chipEl = document.createElement("div");
      new Marker({ element: chipEl, anchor: "bottom-left", offset: [6, -4] })
        .setLngLat(destination(CENTER, RING_M, CHIP_BEARING))
        .addTo(map);
      next.chip = chipEl;
      setEls(next);
      setStatus("ready");
    });

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      tweenRef.current?.kill();
      tweenRef.current = null;
      ringSourceRef.current = null;
      mapRef.current = null;
      map.remove();
    };
  }, [active]);

  /* Restyle whenever tokens (mode / theme) change. */
  useEffect(() => {
    const map = mapRef.current;
    if (!map || status !== "ready") return;
    applyTheme(map, tokens);
    map.setPaintProperty("ring-fill", "fill-color", tokens.accent);
    map.setPaintProperty("ring-line", "line-color", tokens.accent);
  }, [tokens, status]);

  /* Grow the ring once the map is ready. */
  useEffect(() => {
    const src = ringSourceRef.current;
    if (!src || status !== "ready") return;
    if (reducedMotion) {
      src.setData(circlePolygon(CENTER, RING_M));
      const t = window.setTimeout(() => setRingDone(true), 0);
      return () => window.clearTimeout(t);
    }
    const state = { r: 0.01 };
    tweenRef.current?.kill();
    tweenRef.current = gsap.to(state, {
      r: RING_M,
      duration: 1.5,
      delay: 0.35,
      ease: "power3.out",
      onUpdate: () => src.setData(circlePolygon(CENTER, state.r)),
      onComplete: () => setRingDone(true),
    });
    return () => {
      tweenRef.current?.kill();
    };
  }, [status, reducedMotion]);

  /* Wheel zoom only while the map has focus, so the page never gets scroll-jacked. */
  const onFocus = () => {
    setFocused(true);
    mapRef.current?.scrollZoom.enable();
  };
  const onBlur = (e: React.FocusEvent) => {
    if (wrapRef.current?.contains(e.relatedTarget as Node | null)) return;
    setFocused(false);
    mapRef.current?.scrollZoom.disable();
  };

  const failed = status === "failed";
  const showRing = failed || ringDone;

  return (
    <div className="w-full max-w-[920px]">
      <MapChromeStyles />
      <PinStyles />
      <div
        ref={wrapRef}
        className="hs-map aspect-[4/5] w-full sm:aspect-[16/10]"
        data-hs-map={status}
        onFocus={onFocus}
        onBlur={onBlur}
        onKeyDown={(e) => {
          if (e.key === "Escape") (document.activeElement as HTMLElement | null)?.blur();
        }}
      >
        <MapPlaceholder horizon={0.62} />

        {/* The live map. Fades in once the style has loaded; hidden if it never does. */}
        <div
          ref={mapElRef}
          role="region"
          aria-label="Map of homes within a nine-minute walk of the campus gate"
          className="absolute inset-0"
          style={{
            opacity: status === "ready" ? 1 : 0,
            visibility: failed ? "hidden" : "visible",
            transition: "opacity var(--hs-dur-slow) var(--hs-ease-out)",
          }}
        />

        {/* Live markers, rendered into MapLibre's marker shells. */}
        {status === "ready" &&
          PLACES.map((p) => els[p.id] && createPortal(<Pin place={p} />, els[p.id], p.id))}
        {status === "ready" &&
          els.chip &&
          createPortal(<WalkChip visible={ringDone} reduced={reducedMotion} />, els.chip, "chip")}

        {/* Offline: the same pins and ring on the tinted placeholder. */}
        {failed && box.w > 0 && <OfflineScene box={box} showRing={showRing} reduced={reducedMotion} />}

        {/* Zoom hint — only while the map is not focused. */}
        {status === "ready" && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-3 top-3 rounded-full bg-hs-surface/90 px-2.5 py-1 text-[11px] text-hs-muted shadow-[0_1px_2px_rgba(27,26,23,0.06)]"
            style={{
              opacity: focused ? 0 : 1,
              transform: focused ? "translateY(-2px)" : "none",
              transition: "opacity var(--hs-dur-base) var(--hs-ease-out), transform var(--hs-dur-base) var(--hs-ease-out)",
            }}
          >
            Drag to look around · click to zoom
          </div>
        )}
        {failed && (
          <div className="pointer-events-none absolute left-3 top-3 rounded-full bg-hs-surface/90 px-2.5 py-1 text-[11px] text-hs-muted">
            Map tiles are offline — showing places only
          </div>
        )}
        {status === "ready" && <MapCredit text={ATTRIBUTION} />}
      </div>
    </div>
  );
}

/* ---------- pieces ---------- */

function Pin({ place }: { place: Place }) {
  if (place.landmark) {
    return (
      <div className="relative flex flex-col items-center">
        <ListingPin size={44} label={place.label} />
        <span className="absolute top-full mt-0.5 whitespace-nowrap rounded-full bg-hs-surface px-2 py-0.5 text-[11px] font-medium text-hs-ink shadow-[0_1px_2px_rgba(27,26,23,0.08),0_3px_8px_-2px_rgba(27,26,23,0.18)]">
          {place.label}
        </span>
      </div>
    );
  }
  return <ListingPin size={30} label={place.label} />;
}

function WalkChip({ visible, reduced }: { visible: boolean; reduced: boolean }) {
  return (
    <motion.div
      initial={reduced ? false : { opacity: 0, scale: 0.7, y: 4 }}
      animate={visible ? { opacity: 1, scale: 1, y: 0 } : { opacity: 0, scale: 0.7, y: 4 }}
      transition={reduced ? { duration: 0 } : SPRING}
      style={{ transformOrigin: "0% 100%" }}
      className="flex items-center gap-1.5 whitespace-nowrap rounded-full bg-hs-accent px-2.5 py-1 text-[12px] font-semibold text-hs-on-accent shadow-[0_1px_2px_rgba(27,26,23,0.12),0_6px_14px_-4px_rgba(27,26,23,0.35)]"
    >
      <span className="hs-tabular">{RING_LABEL}</span>
    </motion.div>
  );
}

/** Pixel layout for the no-network state: same geometry, flat projection. */
function OfflineScene({ box, showRing, reduced }: { box: { w: number; h: number }; showRing: boolean; reduced: boolean }) {
  const mpp = metresPerPixel(CENTER[1], zoomFor(box.w));
  const toPx = (p: LngLat) => {
    const o = localOffset(CENTER, p);
    return { x: box.w / 2 + o.east / mpp, y: box.h / 2 - o.north / mpp };
  };
  const r = RING_M / mpp;
  const chip = toPx(destination(CENTER, RING_M, CHIP_BEARING));
  return (
    <>
      <svg className="absolute inset-0 h-full w-full" aria-hidden="true">
        <circle
          cx={box.w / 2}
          cy={box.h / 2}
          r={r}
          fill="var(--hs-accent)"
          fillOpacity={0.12}
          stroke="var(--hs-accent)"
          strokeWidth={1.5}
        />
      </svg>
      {PLACES.map((p) => {
        const { x, y } = toPx(p.lngLat);
        return (
          <div key={p.id} className="absolute" style={{ left: x, top: y, transform: "translate(-50%, -100%)" }}>
            <Pin place={p} />
          </div>
        );
      })}
      <div className="absolute" style={{ left: chip.x + 6, top: chip.y - 4, transform: "translateY(-100%)" }}>
        <WalkChip visible={showRing} reduced={reduced} />
      </div>
    </>
  );
}

export default NeighbourhoodMap;
