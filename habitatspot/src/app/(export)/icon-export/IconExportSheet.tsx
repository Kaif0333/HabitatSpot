"use client";

import { useEffect, type CSSProperties } from "react";
import { AppIcon } from "@/components/visuals/svg/AppIconPreview";
import { AppIcon3D } from "@/components/visuals/svg/AppIcon3D";
import {
  Favicon,
  LOGO_CHARCOAL,
  LOGO_WHITE,
  LogoMark,
  faviconSvgSource,
  logoSvgSource,
} from "@/components/visuals/svg/LogoMark";
import { ClusterArt, HereArt, PinArt, PinStyles } from "@/components/visuals/svg/MapPins";
import { NoPhotoCard, type NoPhotoKind } from "@/components/visuals/svg/NoPhotoCard";

/**
 * Every generated file in public/ that starts life as pixels is a screenshot of
 * one stage on this sheet, and every generated file that starts life as text is
 * a `[data-export-text]` stage. scripts/export-icons.mjs reads both, so the
 * lists below are the single source of truth for what gets written.
 *
 * App icons are mode-neutral by design: the sheet pins Stay + light while it is
 * open so the tokens resolve to the warm neutral (#faf6f0 → #efe6da) and the
 * Stay accent, whatever the visitor last picked. Stages that need another mode's
 * colours (the map sprite, the no-photo tiles) override the custom properties
 * inline, because `:root[data-mode]` cannot be re-scoped further down the tree.
 */

/** One source for the mark's two mono fills (the logo card's own colours). */
const CHARCOAL = LOGO_CHARCOAL;
const WHITE = LOGO_WHITE;

/**
 * The SVG box is 24 units and the visible pin is 22.5 of them, so a pin at 56 %
 * of the canvas needs the box at 56 / (22.5 / 24).
 */
const VISIBLE = 22.5 / 24;
const MASKABLE_MARK = Number((0.56 / VISIBLE).toFixed(4)); // ≈ 0.5973

type IconTarget = {
  file: string;
  size: number;
  shape: "squircle" | "square";
  mark?: number;
  /** inline token overrides, e.g. the maskable icon's solid charcoal ground */
  vars?: CSSProperties;
  why: string;
};

const ICONS: IconTarget[] = [
  {
    file: "icons/icon-192.png",
    size: 192,
    shape: "squircle",
    why: "PWA icon. The squircle stays baked: this is the purpose:any icon, shown as-is in install prompts and desktop launchers, so it must already be a tile.",
  },
  { file: "icons/apple-touch-icon-180.png", size: 180, shape: "square", why: "iOS home screen (iOS cuts its own corner)" },
  {
    file: "icons/icon-512.png",
    size: 512,
    shape: "squircle",
    why: "PWA icon, squircle baked for the same reason as 192",
  },
  {
    file: "icons/maskable-512.png",
    size: 512,
    shape: "square",
    mark: MASKABLE_MARK,
    vars: { "--hs-ground": CHARCOAL, "--hs-ground-2": CHARCOAL, "--hs-accent": WHITE } as CSSProperties,
    why: "Android adaptive icon: solid #2B2B2B ground and a white pin, per the logo card; visible pin 56 % of the canvas, safe circle clear",
  },
  { file: "icons/icon-1024.png", size: 1024, shape: "square", why: "store master, full-bleed (stores cut the corner)" },
];

/** The mono mark on transparent, charcoal and white, from the same master path. */
const LOGO_PNGS: Array<{ file: string; size: number; colour: string; why: string }> = [
  { file: "logo-charcoal.png", size: 1024, colour: CHARCOAL, why: "master mark, charcoal on transparent" },
  { file: "logo-white.png", size: 1024, colour: WHITE, why: "master mark, white on transparent" },
];

/** The favicon variant (bigger arch, shorter tip, 8 % margin) as PNG fallbacks. */
const FAVICON_SIZES = [512, 192, 48, 32, 16];

// iOS launch-image sizes (portrait). Landscape twins are generated below.
const SPLASH_PORTRAIT: Array<[number, number, string]> = [
  [1284, 2778, "iPhone 12/13 Pro Max, 14 Plus"],
  [1170, 2532, "iPhone 12/13/14, 12/13 Pro"],
  [1125, 2436, "iPhone X/XS/11 Pro, 12/13 mini"],
  [828, 1792, "iPhone XR/11"],
  [750, 1334, "iPhone 6/7/8/SE"],
  [2048, 2732, "iPad Pro 12.9"],
];

const SPLASH = SPLASH_PORTRAIT.flatMap(([w, h, device]) => [
  { w, h, device: `${device}, portrait` },
  { w: h, h: w, device: `${device}, landscape` },
]);

/** Icon size on a splash: 22% of the short edge. */
const SPLASH_ICON = 0.22;

/** Mode colours for the map sprite, since tokens cannot be re-scoped in the tree. */
const MODE_VARS: Record<"stay" | "buy" | "jobs", CSSProperties> = {
  stay: { "--hs-map-pin": "#e76f51", "--hs-accent": "#e76f51", "--hs-on-accent": "#1b1a17" } as CSSProperties,
  buy: { "--hs-map-pin": "#2a9d8f", "--hs-accent": "#1f6f5f", "--hs-on-accent": "#ffffff" } as CSSProperties,
  jobs: { "--hs-map-pin": "#3a5bff", "--hs-accent": "#3a5bff", "--hs-on-accent": "#ffffff" } as CSSProperties,
};

const SPRITE_SIZES = [128, 256];

type Sprite = { name: string; art: (size: number) => React.ReactNode; vars?: CSSProperties };

const SPRITES: Sprite[] = [
  { name: "pin-stay", art: (s) => <PinArt size={s} />, vars: MODE_VARS.stay },
  { name: "pin-buy", art: (s) => <PinArt size={s} />, vars: MODE_VARS.buy },
  { name: "pin-jobs", art: (s) => <PinArt size={s} />, vars: MODE_VARS.jobs },
  { name: "pin-charcoal", art: (s) => <PinArt size={s} tone="charcoal" /> },
  { name: "pin-white", art: (s) => <PinArt size={s} tone="white" /> },
  { name: "cluster-stay", art: (s) => <ClusterArt size={s} count={12} />, vars: MODE_VARS.stay },
  { name: "cluster-buy", art: (s) => <ClusterArt size={s} count={12} />, vars: MODE_VARS.buy },
  { name: "cluster-jobs", art: (s) => <ClusterArt size={s} count={12} />, vars: MODE_VARS.jobs },
  { name: "here", art: (s) => <HereArt size={s} /> },
];

/** Static no-photo tiles for email and OG fallbacks; the words stay outside the image. */
const NO_PHOTO_INK: Record<NoPhotoKind, string> = { stay: "#1b1a17", buy: "#1a1c1a", jobs: "#14172a" };
const NO_PHOTO: Array<{ kind: NoPhotoKind; ratio: "4/3" | "1/1"; slug: string; w: number; h: number }> = (
  ["stay", "buy", "jobs"] as const
).flatMap((kind) => [
  { kind, ratio: "4/3" as const, slug: "4x3", w: 1200, h: 900 },
  { kind, ratio: "1/1" as const, slug: "1x1", w: 1200, h: 1200 },
]);

function Caption({ children }: { children: React.ReactNode }) {
  return <figcaption className="max-w-[22rem] font-mono text-[11px] leading-5 text-hs-muted">{children}</figcaption>;
}

function Head({ id, children }: { id: string; children: React.ReactNode }) {
  return (
    <h2 id={id} className="mb-4 font-mono text-[11px] uppercase tracking-[0.14em] text-hs-muted">
      {children}
    </h2>
  );
}

export function IconExportSheet() {
  useEffect(() => {
    const html = document.documentElement;
    const body = document.body;
    const prev = {
      mode: html.dataset.mode,
      dark: html.classList.contains("dark"),
      htmlBg: html.style.background,
      bodyBg: body.style.background,
    };
    // Pin Stay + light without touching the visitor's stored preference.
    html.dataset.mode = "stay";
    html.classList.remove("dark");
    // Transparent page so the squircle icons export with clear corners.
    html.style.background = "transparent";
    body.style.background = "transparent";
    return () => {
      if (prev.mode) html.dataset.mode = prev.mode;
      html.classList.toggle("dark", prev.dark);
      html.style.background = prev.htmlBg;
      body.style.background = prev.bodyBg;
    };
  }, []);

  return (
    <main className="px-8 py-10 text-hs-ink">
      <PinStyles />
      <header className="mb-10 max-w-xl">
        <h1 className="hs-display text-2xl font-semibold tracking-[-0.02em]">Icon export sheet</h1>
        <p className="mt-2 text-sm text-hs-muted">
          Each stage below is screenshotted pixel-for-pixel by{" "}
          <code className="font-mono text-[13px]">node scripts/export-icons.mjs</code>. Nothing here is
          hand-drawn: it is the same mark, the same pins and the same tiles the gallery shows.
        </p>
      </header>

      {/* ---- text files written straight from the master path ---- */}
      <section aria-labelledby="text-h" className="mb-14">
        <Head id="text-h">Vector files</Head>
        <div className="flex flex-col gap-2">
          {[
            { file: "logo.svg", source: logoSvgSource(CHARCOAL) },
            { file: "favicon.svg", source: faviconSvgSource(CHARCOAL, WHITE) },
          ].map(({ file, source }) => (
            <div key={file} className="font-mono text-[11px] leading-5">
              <span className="text-hs-ink">public/{file}</span>
              <pre data-export-text={file} className="hidden">
                {source}
              </pre>
            </div>
          ))}
          <Caption>Written from LOGO_PATH / FAVICON_PATH, so the SVG files can never drift from the component.</Caption>
        </div>
      </section>

      {/* ---- app icons ---- */}
      <section aria-labelledby="icons-h" className="mb-14">
        <Head id="icons-h">App icons</Head>
        <div className="flex flex-wrap items-end gap-10">
          {ICONS.map((t) => (
            <figure key={t.file} className="flex flex-col gap-3">
              <div
                data-export={t.file}
                data-w={t.size}
                data-h={t.size}
                style={{ width: t.size, height: t.size, ...t.vars }}
              >
                <AppIcon
                  size={t.size}
                  shape={t.shape}
                  shadow={false}
                  mark={t.mark}
                  label={`HabitatSpot app icon, ${t.size} px`}
                />
              </div>
              <Caption>
                <span className="text-hs-ink">{t.file}</span>
                <br />
                {t.size} × {t.size} · {t.why}
              </Caption>
            </figure>
          ))}
        </div>
      </section>

      {/* ---- the 3D face, for review only: no [data-export], nothing captured ---- */}
      <section aria-labelledby="three-h" className="mb-14">
        <Head id="three-h">3D face — review</Head>
        <p className="mb-4 max-w-xl text-sm text-hs-muted">
          The icon card asks for the pin as a rendered 3D object: the same extruded mark in cream
          #F5F5F3 with a peach glow in the arch recess, lit like Spot. It is built and reviewable
          here, but the shipped PNGs above are still exported from the flat face. When the founder
          signs this off, swap <code className="font-mono text-[13px]">AppIcon</code> for{" "}
          <code className="font-mono text-[13px]">AppIcon3D</code> in the app-icon stages and re-run
          the export; machines without WebGL fall back to the flat face on their own.
        </p>
        <div className="flex flex-wrap items-end gap-10">
          {[180, 96, 48].map((s) => (
            <figure key={s} className="flex flex-col gap-3">
              <AppIcon3D size={s} label={`HabitatSpot 3D app icon, ${s} px`} />
              <Caption>
                <span className="text-hs-ink">3D face</span>
                <br />
                {s} × {s} · not exported
              </Caption>
            </figure>
          ))}
        </div>
      </section>

      {/* ---- mono mark and favicon rasters ---- */}
      <section aria-labelledby="mark-h" className="mb-14">
        <Head id="mark-h">Mark and favicon PNGs</Head>
        <div className="flex flex-wrap items-end gap-10">
          {LOGO_PNGS.map((t) => (
            <figure key={t.file} className="flex flex-col gap-3">
              <div
                data-export={t.file}
                data-w={t.size}
                data-h={t.size}
                style={{ width: t.size, height: t.size, color: t.colour }}
              >
                <LogoMark size={t.size} />
              </div>
              <Caption>
                <span className="text-hs-ink">{t.file}</span>
                <br />
                {t.size} × {t.size} · {t.why}
              </Caption>
            </figure>
          ))}
          {FAVICON_SIZES.map((s) => (
            <figure key={s} className="flex flex-col gap-3">
              <div
                data-export={`icons/favicon-${s}.png`}
                data-w={s}
                data-h={s}
                style={{ width: s, height: s, color: CHARCOAL }}
              >
                <Favicon size={s} />
              </div>
              <Caption>
                <span className="text-hs-ink">icons/favicon-{s}.png</span>
                <br />
                {s} × {s} · charcoal on transparent
                {s <= 48 ? " · also packed into public/favicon.ico" : ""}
              </Caption>
            </figure>
          ))}
        </div>
      </section>

      {/* ---- MapLibre sprite ---- */}
      <section aria-labelledby="sprite-h" className="mb-14">
        <Head id="sprite-h">Map sprite</Head>
        <p className="mb-4 max-w-xl text-sm text-hs-muted">
          Transparent PNGs for the MapLibre symbol layer, so hundreds of markers cost one image each
          instead of a DOM node with a drop-shadow filter.
        </p>
        <div className="flex flex-wrap items-end gap-8">
          {SPRITES.flatMap((sp) =>
            SPRITE_SIZES.map((s) => (
              <figure key={`${sp.name}-${s}`} className="flex flex-col gap-2">
                <div
                  data-export={`map/sprites/${sp.name}-${s}.png`}
                  data-w={s}
                  data-h={s}
                  style={{ width: s, height: s, lineHeight: 0, ...sp.vars }}
                >
                  {sp.art(s)}
                </div>
                <Caption>
                  <span className="text-hs-ink">
                    map/sprites/{sp.name}-{s}.png
                  </span>
                </Caption>
              </figure>
            )),
          )}
        </div>
      </section>

      {/* ---- no-photo placeholder tiles ---- */}
      <section aria-labelledby="nophoto-h" className="mb-14">
        <Head id="nophoto-h">No-photo tiles</Head>
        <p className="mb-4 max-w-xl text-sm text-hs-muted">
          Captured as PNG, then written as WebP with Pillow for email and OG fallbacks; the PNG stays
          in the export script&rsquo;s scratch folder, so only the WebP lands in public/. No words
          inside the image: the label is real text wherever the tile is used.
        </p>
        <div className="flex flex-wrap items-start gap-8">
          {NO_PHOTO.map((t) => (
            <figure key={`${t.kind}-${t.slug}`} className="flex flex-col gap-2">
              <div
                data-export={`no-photo-${t.kind}-${t.slug}.png`}
                data-webp={`assets/placeholders/no-photo-${t.kind}-${t.slug}.webp`}
                data-w={t.w}
                data-h={t.h}
                style={{ width: t.w, height: t.h, ["--hs-ink" as string]: NO_PHOTO_INK[t.kind] }}
              >
                <NoPhotoCard kind={t.kind} ratio={t.ratio} withCaption={false} className="h-full" />
              </div>
              <Caption>
                <span className="text-hs-ink">
                  assets/placeholders/no-photo-{t.kind}-{t.slug}.webp
                </span>
                <br />
                {t.w} × {t.h}
              </Caption>
            </figure>
          ))}
        </div>
      </section>

      {/* ---- splash screens ---- */}
      <section aria-labelledby="splash-h">
        <Head id="splash-h">Splash screens</Head>
        <div className="flex flex-col gap-10">
          {SPLASH.map(({ w, h, device }) => {
            const file = `splash/splash-${w}x${h}.png`;
            const icon = Math.round(Math.min(w, h) * SPLASH_ICON);
            return (
              <figure key={file} className="flex flex-col gap-3">
                <div
                  data-export={file}
                  data-w={w}
                  data-h={h}
                  className="grid place-items-center bg-hs-ground"
                  style={{ width: w, height: h }}
                >
                  <AppIcon size={icon} shadow={false} label="HabitatSpot" />
                </div>
                <Caption>
                  <span className="text-hs-ink">{file}</span>
                  <br />
                  {w} × {h} · {device} · icon {icon} px, flat (the OS draws no shadow behind a splash)
                </Caption>
              </figure>
            );
          })}
        </div>
      </section>
    </main>
  );
}
