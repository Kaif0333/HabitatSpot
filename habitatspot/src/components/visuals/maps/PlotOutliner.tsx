"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { MapLibreMap, Marker, type ErrorEvent, type GeoJSONSource, type MapSourceDataEvent } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import gsap from "gsap";
import { motion } from "motion/react";
import { RotateCcw } from "lucide-react";
import { useMode } from "@/components/mode/ModeProvider";
import {
  MapChromeStyles,
  MapCredit,
  MapPlaceholder,
  centroid,
  destination,
  localOffset,
  metresPerPixel,
  ringAreaSqm,
  useMapTokens,
  type LngLat,
} from "./mapShared";

/**
 * "Outline your plot" — a satellite map on which a plot boundary draws itself:
 * four survey stakes go into the ground one by one while an accent-2 outline
 * grows vertex to vertex (dashed while drawing, solid once closed), then a soft
 * fill and the area chip pop at the centroid. "Redraw" replays the sequence.
 *
 * TODO(production): switch the raster source to the Google Map Tiles API
 * satellite tiles with a server-issued session token and API key
 * (https://developers.google.com/maps/documentation/tile). Esri World Imagery
 * is used here for the gallery demo only and needs its attribution kept.
 */

// Satellite pictures come through our own domain (the proxy in
// src/app/api/tiles/satellite), never straight from the picture company, so
// nobody outside learns which patch of ground a reader is looking at. The
// proxy swaps the tile order to what the upstream service expects.
const ESRI_TILES = "/api/tiles/satellite/{z}/{x}/{y}";
const ESRI_ATTRIBUTION = "© Esri, Maxar, Earthstar Geographics";

// Farmland on the edge of Nashik, Maharashtra.
const CENTER: LngLat = [73.7712, 20.0198];
/**
 * z18 at the 920 px design width. Esri World Imagery stops at z19, and a 256 px
 * raster source asks for source zoom = map zoom + 1, so map z18 requests exactly
 * z19: native pixels. Anything above this stretches the last tile and the
 * imagery goes soft, which is what the old 19.35 was doing.
 */
const ZOOM = 18;
const DESIGN_W = 920;
/** Narrower frames zoom out so the plot keeps the same share of the map. */
const zoomFor = (width: number) => ZOOM + Math.log2(Math.min(1, Math.max(width, 240) / DESIGN_W));

/**
 * Corners as metres east/north of CENTER. At z18 and 920 px one pixel is
 * 0.2805 m, so the 160 m east–west span is 570 px — the 62% of the map width
 * the card asks for. The 3 m difference between the east and west edges is
 * deliberate: a real plot boundary is never a perfect rectangle.
 */
const CORNERS_M: [number, number][] = [
  [-80, 46],
  [80, 43],
  [80, -46],
  [-80, -43],
];
const SQM_TO_SQYD = 1.19599;

function offsetToLngLat(center: LngLat, east: number, north: number): LngLat {
  const d = Math.hypot(east, north);
  const bearing = (Math.atan2(east, north) * 180) / Math.PI;
  return destination(center, d, bearing);
}

const RING: LngLat[] = CORNERS_M.map(([e, n]) => offsetToLngLat(CENTER, e, n));
const CENTROID = centroid(RING);
const AREA_SQYD = Math.round((ringAreaSqm(RING) * SQM_TO_SQYD) / 10) * 10;
const AREA_LABEL = `${new Intl.NumberFormat("en-IN").format(AREA_SQYD)} sq yd`;

/** Points along the closed ring up to progress p in [0, 4] (edge units). */
function partialRing(p: number): LngLat[] {
  const n = RING.length;
  const full = Math.min(Math.floor(p), n);
  const pts: LngLat[] = RING.slice(0, full + 1 > n ? n : full + 1);
  if (full >= n) return [...RING, RING[0]];
  const frac = p - full;
  if (frac > 0) {
    const a = RING[full];
    const b = RING[(full + 1) % n];
    pts.push([a[0] + (b[0] - a[0]) * frac, a[1] + (b[1] - a[1]) * frac]);
  }
  return pts;
}

const SPRING = { type: "spring", stiffness: 400, damping: 30 } as const;
const CORNER_AT = [0, 0.6, 1.15, 1.7];
const EDGE_AT = [0.15, 0.7, 1.25, 1.8];
const EDGE_DUR = 0.5;
const CLOSE_AT = 2.32;

/* ---------- component ---------- */

export function PlotOutliner({ demo: _demo }: { demo?: boolean }) {
  void _demo;
  const { reducedMotion } = useMode();
  const tokens = useMapTokens();
  const wrapRef = useRef<HTMLDivElement>(null);
  const mapElRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const lineSourceRef = useRef<GeoJSONSource | null>(null);
  const svgLineRef = useRef<SVGPolylineElement>(null);
  const cornerRefs = useRef<(HTMLDivElement | null)[]>([]);
  const tlRef = useRef<gsap.core.Timeline | null>(null);

  const [status, setStatus] = useState<"loading" | "ready" | "failed">("loading");
  const [els, setEls] = useState<Record<string, HTMLDivElement>>({});
  const [closed, setClosed] = useState(false);
  const [chipVisible, setChipVisible] = useState(false);
  const [box, setBox] = useState({ w: 0, h: 0 });
  const [runId, setRunId] = useState(0);
  const [active, setActive] = useState(false);
  const [inView, setInView] = useState(false);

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
          setChipVisible(false);
          setClosed(false);
        }
      },
      { rootMargin: "360px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  /* The map is built early, off-screen; the 2.4 s draw only starts once a third
     of the section is genuinely on screen, so nobody scrolls past a finished plot. */
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { threshold: 0.35 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  /* Create the map while active; tear it down when the card scrolls far away. */
  useEffect(() => {
    const container = mapElRef.current;
    if (!container || !active) return;
    let map: MapLibreMap;
    let cancelled = false;
    let settled = false;
    let tilesOk = 0;
    let tileErrors = 0;

    try {
      map = new MapLibreMap({
        container,
        style: {
          version: 8,
          sources: {
            satellite: {
              type: "raster",
              tiles: [ESRI_TILES],
              tileSize: 256,
              maxzoom: 19,
              attribution: ESRI_ATTRIBUTION,
            },
          },
          layers: [
            {
              id: "satellite",
              type: "raster",
              source: "satellite",
              paint: { "raster-saturation": -0.18, "raster-contrast": 0.03, "raster-fade-duration": 250 },
            },
          ],
        },
        center: CENTER,
        zoom: zoomFor(container.clientWidth || DESIGN_W),
        minZoom: 15,
        // Never past native imagery: z18 is the last zoom Esri can serve unstretched.
        maxZoom: 18,
        maxPitch: 0,
        pitch: 0,
        bearing: 0,
        attributionControl: false, // rendered by <MapCredit> below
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
      if (cancelled || settled) return;
      settled = true;
      setStatus("failed");
    };
    // Give a slow connection time; only give up when nothing at all has arrived.
    const timer = window.setTimeout(() => {
      if (tilesOk === 0) fail();
    }, 20000);
    map.on("error", (e: ErrorEvent) => {
      console.warn("[hs-map] plot:", e.error?.message ?? e.error);
      if ("tile" in e && e.tile) tileErrors += 1;
      else if (!settled) fail();
    });
    map.on("webglcontextlost", () => console.warn("[hs-map] plot: WebGL context lost"));
    map.on("sourcedata", (e: MapSourceDataEvent) => {
      if (e.tile && e.tile.state === "loaded") tilesOk += 1;
    });

    map.on("load", () => {
      if (cancelled) return;
      map.addSource("plot-line", { type: "geojson", data: lineFeature([]) });
      map.addSource("plot-fill", { type: "geojson", data: polygonFeature(RING) });
      map.addLayer({
        id: "plot-fill",
        type: "fill",
        source: "plot-fill",
        paint: { "fill-color": "#000", "fill-opacity": 0 },
      });
      map.addLayer({
        id: "plot-line-dashed",
        type: "line",
        source: "plot-line",
        layout: { "line-cap": "round", "line-join": "round" },
        paint: { "line-color": "#000", "line-width": 3, "line-dasharray": [2.2, 1.7], "line-opacity": 1 },
      });
      map.addLayer({
        id: "plot-line-solid",
        type: "line",
        source: "plot-line",
        layout: { "line-cap": "round", "line-join": "round" },
        paint: { "line-color": "#000", "line-width": 3, "line-opacity": 0 },
      });
      lineSourceRef.current = map.getSource("plot-line") as GeoJSONSource;

      const next: Record<string, HTMLDivElement> = {};
      RING.forEach((p, i) => {
        const el = document.createElement("div");
        // "bottom" puts the stake's tip, not its middle, on the corner.
        new Marker({ element: el, anchor: "bottom" }).setLngLat(p).addTo(map);
        next[`c${i}`] = el;
      });
      const chipEl = document.createElement("div");
      new Marker({ element: chipEl, anchor: "center" }).setLngLat(CENTROID).addTo(map);
      next.chip = chipEl;

      // `load` fires with the first complete frame. If by then every tile has
      // failed (offline), fall back to the tinted placeholder instead.
      if (cancelled || settled) return;
      window.clearTimeout(timer);
      settled = true;
      if (tilesOk === 0 && tileErrors > 0) {
        setStatus("failed");
        return;
      }
      setEls(next);
      setStatus("ready");
    });

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      tlRef.current?.kill();
      tlRef.current = null;
      lineSourceRef.current = null;
      mapRef.current = null;
      map.remove();
    };
  }, [active]);

  /* Colours follow the tokens: the boundary is the lighter accent-2, the fill the deep accent. */
  useEffect(() => {
    const map = mapRef.current;
    if (!map || status !== "ready") return;
    map.setPaintProperty("plot-fill", "fill-color", tokens.accent);
    map.setPaintProperty("plot-line-dashed", "line-color", tokens.accent2);
    map.setPaintProperty("plot-line-solid", "line-color", tokens.accent2);
    map.setPaintProperty("satellite", "raster-brightness-max", tokens.isDark ? 0.82 : 1);
  }, [tokens, status]);

  /* Paint the partial outline into whichever surface is live. */
  const paintLine = useCallback(
    (p: number) => {
      const pts = partialRing(p);
      lineSourceRef.current?.setData(lineFeature(pts));
      const svg = svgLineRef.current;
      if (svg && box.w > 0) {
        const mpp = metresPerPixel(CENTER[1], zoomFor(box.w));
        svg.setAttribute(
          "points",
          pts
            .map((q) => {
              const o = localOffset(CENTER, q);
              return `${(box.w / 2 + o.east / mpp).toFixed(1)},${(box.h / 2 - o.north / mpp).toFixed(1)}`;
            })
            .join(" "),
        );
      }
    },
    [box.w, box.h],
  );

  const setClosedPaint = useCallback((on: boolean) => {
    const map = mapRef.current;
    if (!map || !map.getLayer("plot-line-solid")) return;
    map.setPaintProperty("plot-line-dashed", "line-opacity", on ? 0 : 1);
    map.setPaintProperty("plot-line-solid", "line-opacity", on ? 1 : 0);
    map.setPaintProperty("plot-fill", "fill-opacity", on ? 0.18 : 0);
  }, []);

  /* The drawing timeline. Runs when the scene is ready and again on every Redraw. */
  const ready = status === "ready" || status === "failed";
  useEffect(() => {
    if (!ready || !inView) return;
    const corners = cornerRefs.current.filter(Boolean) as HTMLDivElement[];
    if (corners.length < RING.length) return;

    tlRef.current?.kill();
    setClosedPaint(false);

    if (reducedMotion) {
      gsap.set(corners, { scale: 1, opacity: 1 });
      paintLine(RING.length);
      setClosedPaint(true);
      const t = window.setTimeout(() => {
        setClosed(true);
        setChipVisible(true);
      }, 0);
      return () => window.clearTimeout(t);
    }

    gsap.set(corners, { scale: 0, opacity: 0 });
    paintLine(0);
    const prog = { v: 0 };
    const tl = gsap.timeline({ paused: true });
    tl.call(
      () => {
        setChipVisible(false);
        setClosed(false);
      },
      undefined,
      0,
    );
    corners.forEach((c, i) => {
      tl.to(c, { scale: 1, opacity: 1, duration: 0.42, ease: "back.out(2.2)" }, CORNER_AT[i]);
    });
    EDGE_AT.forEach((at, i) => {
      tl.to(prog, { v: i + 1, duration: EDGE_DUR, ease: "power2.inOut", onUpdate: () => paintLine(prog.v) }, at);
    });
    tl.call(
      () => {
        paintLine(RING.length);
        setClosedPaint(true);
        setClosed(true);
      },
      undefined,
      CLOSE_AT,
    );
    tl.call(() => setChipVisible(true), undefined, CLOSE_AT + 0.12);
    tlRef.current = tl;
    // A beat after mount so the imagery has settled under it.
    const start = window.setTimeout(() => tl.play(), runId === 0 ? 350 : 60);
    return () => {
      window.clearTimeout(start);
      tl.kill();
    };
  }, [ready, inView, runId, reducedMotion, paintLine, setClosedPaint]);

  const onFocus = () => mapRef.current?.scrollZoom.enable();
  const onBlur = (e: React.FocusEvent) => {
    if (wrapRef.current?.contains(e.relatedTarget as Node | null)) return;
    mapRef.current?.scrollZoom.disable();
  };

  const failed = status === "failed";
  const cornerNode = (i: number) => (
    <div
      ref={(el) => {
        cornerRefs.current[i] = el;
      }}
      // The stake grows up out of its own tip, not out of thin air.
      style={{ opacity: reducedMotion ? 1 : 0, transformOrigin: "50% 100%" }}
    >
      <CornerStake index={i} />
    </div>
  );

  /* Fallback geometry in pixels. */
  const mpp = metresPerPixel(CENTER[1], zoomFor(box.w));
  const toPx = (p: LngLat) => {
    const o = localOffset(CENTER, p);
    return { x: box.w / 2 + o.east / mpp, y: box.h / 2 - o.north / mpp };
  };
  const fallbackPoly = RING.map((p) => {
    const q = toPx(p);
    return `${q.x.toFixed(1)},${q.y.toFixed(1)}`;
  }).join(" ");
  const fallbackCentroid = toPx(CENTROID);

  return (
    <div className="w-full max-w-[920px]">
      <MapChromeStyles />
      <div
        ref={wrapRef}
        className="hs-map aspect-[16/9] w-full sm:aspect-square"
        data-hs-map={status}
        onFocus={onFocus}
        onBlur={onBlur}
        onKeyDown={(e) => {
          if (e.key === "Escape") (document.activeElement as HTMLElement | null)?.blur();
        }}
      >
        <MapPlaceholder horizon={0.56} />

        <div
          ref={mapElRef}
          role="region"
          aria-label={`Satellite view with the plot boundary outlined, about ${AREA_LABEL}`}
          className="absolute inset-0"
          style={{
            opacity: status === "ready" ? 1 : 0,
            visibility: failed ? "hidden" : "visible",
            transition: "opacity var(--hs-dur-slow) var(--hs-ease-out)",
          }}
        />

        {/* Warm grade over the imagery: turned earth, not mint, so the tiles land in
            the same grade as the Buy hero — then a sun-from-right vignette. */}
        {status === "ready" && (
          <div aria-hidden="true" className="pointer-events-none absolute inset-0">
            <div
              className="absolute inset-0 mix-blend-multiply"
              style={{
                background: "color-mix(in oklab, var(--hs-ground-2) 74%, var(--hs-buy-terracotta))",
                opacity: tokens.isDark ? 0.12 : 0.22,
              }}
            />
            <div
              className="absolute inset-0"
              style={{
                background:
                  "radial-gradient(120% 95% at 78% 28%, transparent 48%, color-mix(in oklab, var(--hs-charcoal) 26%, transparent) 100%)",
              }}
            />
          </div>
        )}

        {/* Live markers. */}
        {status === "ready" && RING.map((_, i) => els[`c${i}`] && createPortal(cornerNode(i), els[`c${i}`], `c${i}`))}
        {status === "ready" && els.chip && createPortal(<AreaChip visible={chipVisible} reduced={reducedMotion} />, els.chip, "chip")}

        {/* Offline: same boundary on the tinted placeholder. */}
        {failed && box.w > 0 && (
          <>
            <svg className="absolute inset-0 h-full w-full" aria-hidden="true">
              <polygon points={fallbackPoly} fill="var(--hs-accent)" fillOpacity={closed ? 0.18 : 0} style={{ transition: "fill-opacity 300ms" }} />
              <polyline
                ref={svgLineRef}
                fill="none"
                stroke="var(--hs-accent-2)"
                strokeWidth={3}
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeDasharray={closed ? undefined : "6 4.5"}
              />
            </svg>
            {RING.map((p, i) => {
              const q = toPx(p);
              // Anchored on the stake's tip, like the live markers.
              return (
                <div key={i} className="absolute" style={{ left: q.x, top: q.y, transform: "translate(-50%, -100%)" }}>
                  {cornerNode(i)}
                </div>
              );
            })}
            <div
              className="absolute"
              style={{ left: fallbackCentroid.x, top: fallbackCentroid.y, transform: "translate(-50%, -50%)" }}
            >
              <AreaChip visible={chipVisible} reduced={reducedMotion} />
            </div>
            <div className="pointer-events-none absolute left-3 top-3 rounded-full bg-hs-surface/90 px-2.5 py-1 text-[11px] text-hs-muted">
              Imagery unavailable — showing the boundary only
            </div>
          </>
        )}
        {status === "ready" && <MapCredit text={ESRI_ATTRIBUTION} />}
      </div>

      <div className="mt-3 flex items-center justify-between gap-4">
        <p className="text-[12px] text-hs-muted">Indicative boundary, not a survey</p>
        <motion.button
          type="button"
          onClick={() => {
            setChipVisible(false);
            setClosed(false);
            setRunId((n) => n + 1);
          }}
          whileTap={reducedMotion ? undefined : { scale: 0.97 }}
          transition={SPRING}
          className="group inline-flex min-h-hs-tap items-center gap-1.5 rounded-full border border-hs-line bg-hs-surface px-3.5 py-1.5 text-[13px] font-medium text-hs-ink transition-[transform,box-shadow] duration-[var(--hs-dur-fast)] ease-[var(--hs-ease-out)] hover:-translate-y-0.5 hover:shadow-[0_1px_2px_rgba(27,26,23,0.06),0_8px_16px_-8px_rgba(27,26,23,0.25)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-hs-accent-2 motion-reduce:hover:translate-y-0"
        >
          <RotateCcw size={14} strokeWidth={2} className="text-hs-muted transition-colors group-hover:text-hs-ink" aria-hidden="true" />
          Redraw
        </motion.button>
      </div>
    </div>
  );
}

/* ---------- pieces ---------- */

/**
 * Corner handle: the survey stake, driven into the ground at the corner, so the
 * boundary reads as something a person walked and marked out. 40 px tall,
 * anchored on the tip, hover nudges it 2 px to say "you can move this".
 *
 * TODO(asset): this is the SVG stake from ComparePlotSlabs standing in for the
 * clay buy-icon-stake.webp, which is not generated yet. Swap the <svg> for the
 * PNG at the same 40 px and the same tip anchor and nothing re-lays out.
 */
const STAKE_H = 40;
const STAKE_W = (14 / 30) * STAKE_H;
const STAKE_SHADOW =
  "drop-shadow(0 1px 1px rgba(27,26,23,0.35)) drop-shadow(0 4px 7px rgba(27,26,23,0.42))";

function CornerStake({ index }: { index: number }) {
  return (
    <div
      role="img"
      aria-label={`Corner ${index + 1}`}
      className="transition-transform duration-[var(--hs-dur-fast)] ease-[var(--hs-ease-out)] hover:-translate-y-0.5 motion-reduce:transition-none motion-reduce:hover:translate-y-0"
      style={{ cursor: "grab", filter: STAKE_SHADOW }}
    >
      <svg viewBox="0 0 14 30" width={STAKE_W} height={STAKE_H} className="block" aria-hidden="true">
        <rect x="6.25" y="1" width="1.5" height="29" rx="0.75" fill="var(--hs-ink)" />
        <path d="M7.75 2.5 H13.5 L11.2 6 L13.5 9.5 H7.75 Z" fill="var(--hs-accent)" />
      </svg>
    </div>
  );
}

function AreaChip({ visible, reduced }: { visible: boolean; reduced: boolean }) {
  return (
    <motion.div
      initial={reduced ? false : { opacity: 0, scale: 0.7 }}
      animate={visible ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.7 }}
      transition={reduced ? { duration: 0 } : SPRING}
      className="hs-tabular whitespace-nowrap rounded-full bg-hs-surface px-3 py-1.5 text-[13px] font-semibold text-hs-ink shadow-[0_1px_2px_rgba(27,26,23,0.1),0_8px_18px_-6px_rgba(27,26,23,0.35)]"
    >
      {AREA_LABEL}
    </motion.div>
  );
}

/* ---------- geojson helpers ---------- */

function lineFeature(pts: LngLat[]): GeoJSON.Feature<GeoJSON.LineString> {
  return { type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: pts.length ? pts : [CENTER, CENTER] } };
}

function polygonFeature(ring: LngLat[]): GeoJSON.Feature<GeoJSON.Polygon> {
  return { type: "Feature", properties: {}, geometry: { type: "Polygon", coordinates: [[...ring, ring[0]]] } };
}

export default PlotOutliner;
