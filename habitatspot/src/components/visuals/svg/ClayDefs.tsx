"use client";

import { useId, useMemo, type CSSProperties } from "react";

/**
 * One source for the clay look.
 *
 * Everything drawn as "matte clay" — the hired badge, the stopwatch, the
 * employer post illustration, the owner/agent discs — shares these filters and
 * gradients instead of each file inventing its own: one soft drop shadow, one
 * inner shadow, one top-right sheen and one lower-left rim light. Ids are
 * scoped with `useId` so two instances on a page never collide.
 *
 * The tint overlay lives here too: a mode colour masked into a clay PNG, which
 * is how a Stay-coral icon is shown in Buy green or Jobs violet until the
 * per-mode icon exports land.
 *
 * Numbers are quoted for a 512-unit viewBox; pass `scale` for other boxes
 * (a 256-unit badge uses scale 0.5) so the light reads the same at every size.
 */

export type ClayIds = {
  /** soft two-step drop shadow */
  shadow: string;
  /** inner shadow, for a face pressed into a rim */
  inner: string;
  /** top-right radial sheen */
  sheen: string;
  /** lower-left rim light */
  rim: string;
  /** `url(#id)` for any of the above */
  url: (key: "shadow" | "inner" | "sheen" | "rim") => string;
};

/** Page-unique ids for one clay object. */
export function useClayIds(): ClayIds {
  const uid = useId().replace(/:/g, "");
  return useMemo(() => {
    const ids = {
      shadow: `${uid}-clay-shadow`,
      inner: `${uid}-clay-inner`,
      sheen: `${uid}-clay-sheen`,
      rim: `${uid}-clay-rim`,
    };
    return { ...ids, url: (key: "shadow" | "inner" | "sheen" | "rim") => `url(#${ids[key]})` };
  }, [uid]);
}

/** The shared `<defs>`. Drop it straight inside an `<svg>`. */
export function ClayDefs({ ids, scale = 1 }: { ids: ClayIds; scale?: number }) {
  const s = (v: number) => Number((v * scale).toFixed(2));
  return (
    <defs>
      <filter id={ids.shadow} x="-25%" y="-25%" width="150%" height="160%">
        <feDropShadow dx="0" dy={s(14)} stdDeviation={s(14)} floodColor="var(--hs-charcoal)" floodOpacity="0.16" />
        <feDropShadow dx="0" dy={s(2)} stdDeviation={s(2)} floodColor="var(--hs-charcoal)" floodOpacity="0.08" />
      </filter>

      <filter id={ids.inner} x="-20%" y="-20%" width="140%" height="140%">
        <feOffset in="SourceAlpha" dx="0" dy={s(5)} result="off" />
        <feGaussianBlur in="off" stdDeviation={s(7)} result="blur" />
        <feComposite in="SourceAlpha" in2="blur" operator="out" result="cut" />
        <feFlood floodColor="var(--hs-charcoal)" floodOpacity="0.20" result="tone" />
        <feComposite in="tone" in2="cut" operator="in" result="shade" />
        <feComposite in="shade" in2="SourceGraphic" operator="over" />
      </filter>

      <radialGradient id={ids.sheen} cx="35%" cy="28%" r="70%">
        <stop offset="0%" stopColor="var(--hs-cream)" stopOpacity="0.55" />
        <stop offset="60%" stopColor="var(--hs-cream)" stopOpacity="0" />
      </radialGradient>

      <linearGradient id={ids.rim} x1="0" y1="1" x2="0.55" y2="0">
        <stop offset="0%" stopColor="var(--hs-cream)" stopOpacity="0.35" />
        <stop offset="55%" stopColor="var(--hs-cream)" stopOpacity="0" />
      </linearGradient>
    </defs>
  );
}

/** The same shadow as a CSS filter, for DOM elements and clay PNGs. */
export const CLAY_SHADOW =
  "drop-shadow(0 2px 2px rgba(27,26,23,0.10)) drop-shadow(0 12px 18px rgba(27,26,23,0.16))";

/** A calmer pair for small objects (badges, icons inside a card). */
export const CLAY_SHADOW_SMALL =
  "drop-shadow(0 1px 1px rgba(27,26,23,0.08)) drop-shadow(0 4px 10px rgba(27,26,23,0.10))";

const TINT_STYLES = `
.hs-clay-tint{position:absolute;inset:0;display:none;pointer-events:none;mix-blend-mode:multiply;
  -webkit-mask-size:100% 100%;mask-size:100% 100%;-webkit-mask-repeat:no-repeat;mask-repeat:no-repeat;
  -webkit-mask-position:center;mask-position:center}
@supports ((-webkit-mask-image:url("#a")) or (mask-image:url("#a"))){.hs-clay-tint{display:block}}
`;

/** Hoisted once per page; renders nothing itself. */
export function ClayTintStyles() {
  return (
    <style href="hs-clay-tint" precedence="default">
      {TINT_STYLES}
    </style>
  );
}

/**
 * Mode tint for a clay PNG: the icon's own alpha masks a flat colour that
 * multiplies over it, so the Stay-coral accent reads green in Buy and violet in
 * Jobs while the cream body stays cream. Hidden outright where masks are
 * unsupported, so a solid block never lands on top of the icon.
 *
 * The parent must be `position: relative`. Replace with the per-mode icon
 * exports when they land — this is the honest stop-gap, not the destination.
 */
export function ClayTintOverlay({
  src,
  tint,
  opacity = 0.55,
  style,
}: {
  /** the same image the icon underneath uses */
  src: string;
  /** the mode colour to multiply in */
  tint: string;
  opacity?: number;
  style?: CSSProperties;
}) {
  return (
    <>
      <ClayTintStyles />
      <span
        aria-hidden="true"
        className="hs-clay-tint"
        style={{
          background: tint,
          opacity,
          WebkitMaskImage: `url(${src})`,
          maskImage: `url(${src})`,
          ...style,
        }}
      />
    </>
  );
}
