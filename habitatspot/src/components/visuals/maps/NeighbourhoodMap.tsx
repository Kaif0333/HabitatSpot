"use client";

/**
 * APPROVED DEVIATION — Blueprint version; the earlier ring-and-pins layout was
 * retired on 5 Sep 2026. The 900 m walking ring, the three listing pins and the
 * "9 min walk" chip are gone: the Blueprint card asks for one pulsing accent dot
 * on an empty junction, and the ring covered about 40% of the frame and read as
 * stock delivery-app UI.
 */

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { MapLibreMap, Marker, type ErrorEvent } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import gsap from "gsap";
import { useMode } from "@/components/mode/ModeProvider";
import { HereDot, PinStyles } from "@/components/visuals/svg/MapPins";
import { MapChromeStyles, MapCredit, MapPlaceholder, mix, useMapTokens, type LngLat, type MapTokens } from "./mapShared";

/**
 * "Near your campus / near your work" — a real MapLibre map restyled to the hs
 * tokens until it reads as one calm surface: cream ground, ivory buildings,
 * sage water and parks, no labels. One pulsing accent dot sits on the junction
 * at the centre and the whole frame drifts 30 px over 20 s so it feels alive.
 * Nothing is draggable; the map is a picture, not a control.
 *
 * Tiles + style: OpenFreeMap Positron (free, no key). Attribution is required
 * and rendered compact in the corner.
 */

// Asked for through our own address, never the map company's. Our route at
// /api/tiles/map fetches the map on the browser's behalf and rewrites every
// address inside this style document to point back at itself, so the squares,
// the symbols and the label typefaces all come from us too. That is the promise
// on the privacy page, and it is also the only thing the site's own
// content-security-policy allows: connect-src permits us and nobody else.
const STYLE_URL = "/api/tiles/map/styles/positron";
const ATTRIBUTION = "© OpenFreeMap © OpenMapTiles Data from OpenStreetMap";

// Manipal, Karnataka — the junction at the MIT campus gate.
const CENTER: LngLat = [74.7935, 13.3515];
const ZOOM = 14.3; // section view, at the 920 px design width
const PREVIEW_ZOOM = 16.2; // listing preview: close enough for street names to be useful
const DESIGN_W = 920;
/** Narrower frames zoom out so the same slice of neighbourhood stays in frame. */
const zoomFor = (width: number, base: number) => base + Math.log2(Math.min(1, Math.max(width, 240) / DESIGN_W));

/** Blueprint drift: 30 px each way, 20 s per leg, linear, forever. */
const DRIFT_PX = 30;
const DRIFT_S = 20;

/** Pre-rendered stills of this exact style, for browsers with no WebGL at all. */
const FALLBACK_WIDE = "/assets/stay/stay-neighbourhood-map-16x9.webp";
const FALLBACK_TALL = "/assets/stay/stay-neighbourhood-map-4x5.webp";

/* ---------- restyle the Positron layers to our tokens ---------- */

function applyTheme(map: MapLibreMap, t: MapTokens, labels: boolean) {
  const style = map.getStyle();
  if (!style?.layers) return;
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
      // Water, parks and landcover are the one sage in every mode and theme.
      if (id === "water") set(id, "fill-color", t.sage);
      else if (id === "park" || id.startsWith("landcover")) set(id, "fill-color", t.sage);
      else if (id === "building") {
        set(id, "fill-color", mix(t.ground, t.ground2, 0.55));
        set(id, "fill-outline-color", mix(t.ground2, t.line, 0.6));
      } else if (id.startsWith("landuse")) set(id, "fill-color", mix(t.ground, t.ground2, 0.4));
      else set(id, "fill-color", t.ground2);
    } else if (type === "line") {
      if (id.startsWith("boundary")) hide(id);
      else if (id === "waterway") set(id, "line-color", t.sage);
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
      // The card hides every name at the section zoom: the map is a texture, not
      // a wayfinding tool. Only the zoomed-in listing preview keeps its labels.
      if (!labels) {
        hide(id);
        continue;
      }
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

export function NeighbourhoodMap({ demo: _demo, compact = false }: { demo?: boolean; compact?: boolean }) {
  void _demo;
  const { reducedMotion } = useMode();
  const tokens = useMapTokens();
  const wrapRef = useRef<HTMLDivElement>(null);
  const mapElRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const driftRef = useRef<gsap.core.Tween | null>(null);

  const [status, setStatus] = useState<"loading" | "ready" | "failed">("loading");
  const [dotEl, setDotEl] = useState<HTMLDivElement | null>(null);
  const [stillOk, setStillOk] = useState(true);
  const [active, setActive] = useState(false);

  const baseZoom = compact ? PREVIEW_ZOOM : ZOOM;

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
          setDotEl(null);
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
        zoom: zoomFor(container.clientWidth || DESIGN_W, baseZoom),
        maxPitch: 0,
        attributionControl: false, // rendered by <MapCredit> below with the required text
        // A picture, not a control: no drag, no wheel, no keyboard pan.
        interactive: false,
        renderWorldCopies: false,
      });
    } catch {
      // No WebGL: report it after this tick so the effect itself stays pure.
      const t = window.setTimeout(() => setStatus("failed"), 0);
      return () => window.clearTimeout(t);
    }
    mapRef.current = map;

    const fail = () => {
      if (cancelled || loaded) return;
      setStatus("failed");
    };
    const timer = window.setTimeout(fail, 8000);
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

      // One marker shell; React renders the dot into it through a portal.
      const el = document.createElement("div");
      new Marker({ element: el, anchor: "center" }).setLngLat(CENTER).addTo(map);
      setDotEl(el);
      setStatus("ready");
    });

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      driftRef.current?.kill();
      driftRef.current = null;
      mapRef.current = null;
      map.remove();
    };
  }, [active, baseZoom]);

  /* Restyle whenever tokens (mode / theme) change. */
  useEffect(() => {
    const map = mapRef.current;
    if (!map || status !== "ready") return;
    applyTheme(map, tokens, compact);
  }, [tokens, status, compact]);

  /* The slow drift: 30 px there and back, linear, forever. Never under reduced motion. */
  useEffect(() => {
    const map = mapRef.current;
    if (!map || status !== "ready" || reducedMotion) return;
    // Both ends measured once, off the untouched transform, so jumpTo cannot feed back.
    const origin = map.project(CENTER);
    const end = map.unproject([origin.x + DRIFT_PX, origin.y]);
    const span = end.lng - CENTER[0];
    const state = { t: 0 };
    driftRef.current?.kill();
    driftRef.current = gsap.to(state, {
      t: 1,
      duration: DRIFT_S,
      ease: "none",
      yoyo: true,
      repeat: -1,
      onUpdate: () => map.jumpTo({ center: [CENTER[0] + span * state.t, CENTER[1]] }),
    });
    return () => {
      driftRef.current?.kill();
      driftRef.current = null;
    };
  }, [status, reducedMotion]);

  const failed = status === "failed";

  return (
    <div className={compact ? "w-full max-w-[920px]" : "w-full"}>
      <MapChromeStyles />
      <PinStyles />
      <div
        ref={wrapRef}
        className="hs-map hs-map--fade aspect-[4/5] w-full sm:aspect-[16/9]"
        data-hs-map={status}
      >
        {/* Loading ground, and the bed the fallback still sits on. */}
        {status !== "ready" && <MapPlaceholder horizon={0.62} />}

        {/* The live map. Fades in once the style has loaded; hidden if it never does. */}
        <div
          ref={mapElRef}
          role="region"
          aria-label="Neighbourhood map centred on the campus gate"
          className="absolute inset-0"
          style={{
            opacity: status === "ready" ? 1 : 0,
            visibility: failed ? "hidden" : "visible",
            transition: "opacity var(--hs-dur-slow) var(--hs-ease-out)",
          }}
        />

        {/* No WebGL: a still of this exact style, with the same dot on top.
            TODO(asset): capture stay-neighbourhood-map-16x9.webp and -4x5.webp
            from this map once and commit them to public/assets/stay/ (0 credits).
            Until they exist the still 404s and the tinted placeholder shows through. */}
        {failed && stillOk && (
          <picture>
            <source media="(min-width: 640px)" srcSet={FALLBACK_WIDE} />
            {/* A <picture>, not next/image: the two crops are art direction, not resizing. */}
            <img
              src={FALLBACK_TALL}
              alt=""
              aria-hidden="true"
              decoding="async"
              onError={() => setStillOk(false)}
              className="absolute inset-0 h-full w-full object-cover"
            />
          </picture>
        )}

        {/* The one pulsing dot. On the live map it rides a MapLibre marker; on the
            still it is pinned to the centre. `data-hs-still` stops the pulse for the
            app's own reduced-motion toggle, not only the OS setting. */}
        {status === "ready" &&
          dotEl &&
          createPortal(
            <span className="hs-map-dot grid" data-hs-still={reducedMotion ? "true" : undefined}>
              <HereDot size={44} label="Campus gate" />
            </span>,
            dotEl,
            "dot",
          )}
        {failed && (
          <span
            className="hs-map-dot absolute left-1/2 top-1/2 grid -translate-x-1/2 -translate-y-1/2"
            data-hs-still="true"
          >
            <HereDot size={44} label="Campus gate" />
          </span>
        )}

        {status === "ready" && <MapCredit text={ATTRIBUTION} />}
      </div>
    </div>
  );
}

export default NeighbourhoodMap;
