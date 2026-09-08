import type { CSSProperties, SVGProps } from "react";

/**
 * HabitatSpot brand mark — the single master path.
 * Drawn on a 24-unit grid from the locked numbers:
 *  - plump map pin, height = 1.25 x head width
 *  - doorway-arch cut-out = 42% of head width, arch centre 8% below head centre
 *  - favicon variant: arch 50%, tip shortened 20%, 8% margin
 * Everything that shows a pin (app icon, 3D icon, map pins, favicon) reads its
 * numbers from `pinGeometry()` below, so the shape is never drawn twice.
 * Fill is `currentColor`, so `text-hs-accent` tints it to the active mode.
 */

/**
 * The mark's own two mono fills, from the logo card. These are object colours,
 * not UI tokens: the mark is charcoal #2B2B2B wherever it is printed mono (tab
 * icon, ICO, store master, the gallery's Charcoal tile), and white on a dark or
 * cobalt ground. The ink token `--hs-charcoal` is a different, warmer value and
 * is for text and shadows, so it is deliberately not used here.
 */
export const LOGO_CHARCOAL = "#2B2B2B";
export const LOGO_WHITE = "#FFFFFF";

const GRID = 24;
const HEAD_W = 18; // head width on the 24 grid (3-unit side margins)
const R = HEAD_W / 2;
const CX = GRID / 2;
const CY = 1 + R; // head centre; top of the head sits at y = 1
const FULL_TIP = 1 + HEAD_W * 1.25; // tip y when height = 1.25 x head width
/** Margin the favicon keeps around the mark, as a fraction of its own box. */
const FAVICON_MARGIN = 0.08;

type PinOptions = {
  /** arch width as a fraction of head width */
  archRatio?: number;
  /** 1 = full tip, 0.8 = tip 20% shorter */
  tipScale?: number;
  /** omit the arch cut-out (solid silhouette, used by map pins) */
  solid?: boolean;
};

/** The arch cut-out in plain numbers. */
export type ArchGeometry = {
  /** arch half-width */
  ra: number;
  /** left and right edges */
  x0: number;
  x1: number;
  /** top and bottom of the arch opening */
  top: number;
  bottom: number;
};

/** Every number the mark is made of — the one source for SVG, 3D and sprites. */
export type PinGeometry = {
  grid: number;
  cx: number;
  cy: number;
  r: number;
  /** y of the pin tip */
  tipY: number;
  /** how far the sides stay vertical before curving to the tip */
  bulge: number;
  /** control-point offset just above the tip */
  nearTip: number;
  /** horizontal offset of the tip control points (fixed: the tip keeps its width) */
  tipX: number;
  arch: ArchGeometry;
};

function n(v: number) {
  return Number(v.toFixed(2));
}

/** The locked numbers for one pin variant. Nothing else measures the mark. */
export function pinGeometry({ archRatio = 0.42, tipScale = 1 }: Omit<PinOptions, "solid"> = {}): PinGeometry {
  const tipLen = (FULL_TIP - (CY + R)) * tipScale;
  const archW = HEAD_W * archRatio;
  const ra = archW / 2;
  const archH = archW * 1.15;
  const archCY = CY + HEAD_W * 0.08; // arch centre 8% of head width below head centre
  return {
    grid: GRID,
    cx: CX,
    cy: CY,
    r: R,
    tipY: CY + R + tipLen,
    bulge: 6 * tipScale,
    nearTip: 2.6 * tipScale,
    tipX: 2.4,
    arch: {
      ra,
      x0: CX - ra,
      x1: CX + ra,
      top: archCY - archH / 2,
      bottom: archCY + archH / 2,
    },
  };
}

/** The arch cut-out on its own — map pins inlay it in the opposite colour. */
export function archPath(opts: Omit<PinOptions, "solid"> = {}): string {
  const { arch } = pinGeometry(opts);
  return [
    `M${n(arch.x0)} ${n(arch.bottom)}`,
    `V${n(arch.top + arch.ra)}`,
    `A${n(arch.ra)} ${n(arch.ra)} 0 0 1 ${n(arch.x1)} ${n(arch.top + arch.ra)}`,
    `V${n(arch.bottom)}`,
    "Z",
  ].join(" ");
}

/** Builds the pin outline (+ optional arch cut-out) as an SVG path string. */
export function pinPath({ archRatio = 0.42, tipScale = 1, solid = false }: PinOptions = {}): string {
  const g = pinGeometry({ archRatio, tipScale });
  const outline = [
    `M${g.cx} ${n(g.tipY)}`,
    `C${n(g.cx - g.tipX)} ${n(g.tipY - g.nearTip)} ${n(g.cx - g.r)} ${n(g.cy + g.bulge)} ${n(g.cx - g.r)} ${n(g.cy)}`,
    `A${g.r} ${g.r} 0 1 1 ${n(g.cx + g.r)} ${n(g.cy)}`,
    `C${n(g.cx + g.r)} ${n(g.cy + g.bulge)} ${n(g.cx + g.tipX)} ${n(g.tipY - g.nearTip)} ${g.cx} ${n(g.tipY)}`,
    "Z",
  ].join(" ");

  if (solid) return outline;
  return `${outline} ${archPath({ archRatio, tipScale })}`;
}

/** Master mark path (arch 42%). */
export const LOGO_PATH = pinPath();
/** Favicon path (arch 50%, tip 20% shorter) — reads better at 16 px. */
export const FAVICON_PATH = pinPath({ archRatio: 0.5, tipScale: 0.8 });
/** Solid silhouette, no arch — for map pins that inlay the arch themselves. */
export const PIN_SOLID_PATH = pinPath({ solid: true });
/** The master arch, so a map pin can lay it back in as a light inlay. */
export const ARCH_PATH = archPath();
/** Head geometry, exported so map pins can place their inner shapes exactly. */
export const PIN_HEAD = { cx: CX, cy: CY, r: R, grid: GRID } as const;

/**
 * The favicon's own viewBox: the mark fitted with an 8% margin, so 16 px of tab
 * icon is 84% mark instead of 84% of a box that is mostly air.
 * With the locked numbers this is "-0.857 -1.057 25.714 25.714".
 */
export function faviconViewBox(): string {
  const g = pinGeometry({ archRatio: 0.5, tipScale: 0.8 });
  const x0 = g.cx - g.r;
  const x1 = g.cx + g.r;
  const y0 = g.cy - g.r;
  const y1 = g.tipY;
  const box = Math.max(x1 - x0, y1 - y0) / (1 - 2 * FAVICON_MARGIN);
  const minX = (x0 + x1) / 2 - box / 2;
  const minY = (y0 + y1) / 2 - box / 2;
  const f = (v: number) => Number(v.toFixed(3));
  return `${f(minX)} ${f(minY)} ${f(box)} ${f(box)}`;
}

/**
 * The mode tint is a 200 ms colour change, not the 600 ms body crossfade.
 * `html[data-mode]` is in the selector so it outranks the global rule in
 * globals.css; reduced motion drops it to nothing.
 */
const MARK_STYLES = `
html[data-mode] .hs-logo-mark,html[data-mode] .hs-logo-mark path{
  transition-property:color,fill;transition-duration:200ms;transition-timing-function:var(--hs-ease-out)}
@media (prefers-reduced-motion:reduce){
  html[data-mode] .hs-logo-mark,html[data-mode] .hs-logo-mark path{transition-duration:0ms}}
`;

/** Hoisted once per page by React; safe to render beside every mark. */
export function MarkStyles() {
  return (
    <style href="hs-logo-mark" precedence="default">
      {MARK_STYLES}
    </style>
  );
}

type MarkProps = Omit<SVGProps<SVGSVGElement>, "children"> & {
  /** pixel size (width = height) */
  size?: number;
  /** accessible name; omit for decorative use */
  title?: string;
};

/** The HabitatSpot mark. Colour comes from `currentColor`. */
export function LogoMark({ size = 24, title, className = "", ...rest }: MarkProps) {
  return (
    <>
      <MarkStyles />
      <svg
        viewBox={`0 0 ${GRID} ${GRID}`}
        width={size}
        height={size}
        role={title ? "img" : undefined}
        aria-hidden={title ? undefined : true}
        className={`hs-logo-mark ${className}`}
        {...rest}
      >
        {title ? <title>{title}</title> : null}
        <path d={LOGO_PATH} fill="currentColor" fillRule="evenodd" />
      </svg>
    </>
  );
}

/** Favicon variant — bigger arch, shorter tip, fitted 8% margin. */
export function Favicon({ size = 16, title, className = "", ...rest }: MarkProps) {
  return (
    <>
      <MarkStyles />
      <svg
        viewBox={faviconViewBox()}
        width={size}
        height={size}
        role={title ? "img" : undefined}
        aria-hidden={title ? undefined : true}
        className={`hs-logo-mark ${className}`}
        {...rest}
      >
        {title ? <title>{title}</title> : null}
        <path d={FAVICON_PATH} fill="currentColor" fillRule="evenodd" />
      </svg>
    </>
  );
}

/**
 * The two standalone SVG files, written from the same master.
 * `public/favicon.svg` and `public/logo.svg` are emitted from these by the
 * export sheet + scripts/export-icons.mjs, so no file is ever hand-copied.
 */
export function faviconSvgSource(charcoal: string = LOGO_CHARCOAL, white: string = LOGO_WHITE): string {
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${faviconViewBox()}">`,
    `  <!-- HabitatSpot favicon: arch 50% of head width, tip 20% shorter, 8% margin. Mono; flips with the OS theme. -->`,
    `  <style>`,
    `    path { fill: ${charcoal}; }`,
    `    @media (prefers-color-scheme: dark) { path { fill: ${white}; } }`,
    `  </style>`,
    `  <path fill-rule="evenodd" d="${FAVICON_PATH}"/>`,
    `</svg>`,
    ``,
  ].join("\n");
}

export function logoSvgSource(charcoal: string = LOGO_CHARCOAL): string {
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${GRID} ${GRID}">`,
    `  <!-- HabitatSpot master mark: 24-unit grid, height 1.25x head width, arch 42% of head width. -->`,
    `  <path fill="${charcoal}" fill-rule="evenodd" d="${LOGO_PATH}"/>`,
    `</svg>`,
    ``,
  ].join("\n");
}

type WordmarkProps = {
  /** height of the mark in px; the word scales with it */
  size?: number;
  className?: string;
  style?: CSSProperties;
};

/** Mark + "HabitatSpot" in the display face at weight 600. Inherits colour. */
export function Wordmark({ size = 28, className = "", style }: WordmarkProps) {
  return (
    <span
      className={`inline-flex items-center gap-[0.32em] leading-none ${className}`}
      style={{ fontSize: size * 0.82, ...style }}
      aria-label="HabitatSpot"
      role="img"
    >
      <LogoMark size={size} className="shrink-0" />
      <span className="hs-display font-semibold tracking-[-0.02em]">HabitatSpot</span>
    </span>
  );
}
