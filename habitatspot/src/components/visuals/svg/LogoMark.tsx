import type { CSSProperties, SVGProps } from "react";

/**
 * HabitatSpot brand mark — the single master path.
 * Drawn on a 24-unit grid from the locked numbers:
 *  - plump map pin, height = 1.25 x head width
 *  - doorway-arch cut-out = 42% of head width, arch centre 8% below head centre
 *  - favicon variant: arch 50%, tip shortened 20%
 * Everything that shows a pin (app icon, map pins, favicon) imports these paths.
 * Fill is `currentColor`, so `text-hs-accent` tints it to the active mode.
 */

const GRID = 24;
const HEAD_W = 18; // head width on the 24 grid (3-unit side margins)
const R = HEAD_W / 2;
const CX = GRID / 2;
const CY = 1 + R; // head centre; top of the head sits at y = 1
const FULL_TIP = 1 + HEAD_W * 1.25; // tip y when height = 1.25 x head width

type PinOptions = {
  /** arch width as a fraction of head width */
  archRatio?: number;
  /** 1 = full tip, 0.8 = tip 20% shorter */
  tipScale?: number;
  /** omit the arch cut-out (solid silhouette, used by map pins) */
  solid?: boolean;
};

function n(v: number) {
  return Number(v.toFixed(2));
}

/** Builds the pin outline (+ optional arch cut-out) as an SVG path string. */
export function pinPath({ archRatio = 0.42, tipScale = 1, solid = false }: PinOptions = {}): string {
  const tipLen = (FULL_TIP - (CY + R)) * tipScale;
  const tipY = CY + R + tipLen;
  const bulge = 6 * tipScale; // how far the sides stay vertical before curving to the tip
  const nearTip = 2.6 * tipScale;

  const outline = [
    `M${CX} ${n(tipY)}`,
    `C${n(CX - 2.4)} ${n(tipY - nearTip)} ${n(CX - R)} ${n(CY + bulge)} ${n(CX - R)} ${n(CY)}`,
    `A${R} ${R} 0 1 1 ${n(CX + R)} ${n(CY)}`,
    `C${n(CX + R)} ${n(CY + bulge)} ${n(CX + 2.4)} ${n(tipY - nearTip)} ${CX} ${n(tipY)}`,
    "Z",
  ].join(" ");

  if (solid) return outline;

  const archW = HEAD_W * archRatio;
  const ra = archW / 2;
  const archH = archW * 1.15;
  const archCY = CY + HEAD_W * 0.08;
  const top = archCY - archH / 2;
  const bottom = archCY + archH / 2;
  const arch = [
    `M${n(CX - ra)} ${n(bottom)}`,
    `V${n(top + ra)}`,
    `A${n(ra)} ${n(ra)} 0 0 1 ${n(CX + ra)} ${n(top + ra)}`,
    `V${n(bottom)}`,
    "Z",
  ].join(" ");

  return `${outline} ${arch}`;
}

/** Master mark path (arch 42%). */
export const LOGO_PATH = pinPath();
/** Favicon path (arch 50%, tip 20% shorter) — reads better at 16 px. */
export const FAVICON_PATH = pinPath({ archRatio: 0.5, tipScale: 0.8 });
/** Solid silhouette, no arch — for map pins where a white dot sits inside. */
export const PIN_SOLID_PATH = pinPath({ solid: true });
/** Head geometry, exported so map pins can place their inner dot exactly. */
export const PIN_HEAD = { cx: CX, cy: CY, r: R, grid: GRID } as const;

type MarkProps = Omit<SVGProps<SVGSVGElement>, "children"> & {
  /** pixel size (width = height) */
  size?: number;
  /** accessible name; omit for decorative use */
  title?: string;
};

/** The HabitatSpot mark. Colour comes from `currentColor`. */
export function LogoMark({ size = 24, title, className, ...rest }: MarkProps) {
  return (
    <svg
      viewBox={`0 0 ${GRID} ${GRID}`}
      width={size}
      height={size}
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      className={className}
      {...rest}
    >
      {title ? <title>{title}</title> : null}
      <path d={LOGO_PATH} fill="currentColor" fillRule="evenodd" />
    </svg>
  );
}

/** Favicon variant — bigger arch, shorter tip. */
export function Favicon({ size = 16, title, className, ...rest }: MarkProps) {
  return (
    <svg
      viewBox={`0 0 ${GRID} ${GRID}`}
      width={size}
      height={size}
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      className={className}
      {...rest}
    >
      {title ? <title>{title}</title> : null}
      <path d={FAVICON_PATH} fill="currentColor" fillRule="evenodd" />
    </svg>
  );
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
