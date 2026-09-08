"use client";

import type { CSSProperties, ReactNode } from "react";

/**
 * Small SVG "ground" props that sit around Spot in each scene.
 * The clay shapes are one cream in every mode and theme (--hs-clay-cream), like
 * every other clay object; only the accents follow the mode. All props share a
 * 200x200 box that is scaled to the art box's HEIGHT and centred, so the card's
 * "60% of the box height" rules hold in both the 4:5 and the 3:2 layout.
 */

const cream = "var(--hs-clay-cream)";
const line = "var(--hs-line)";
const accent = "var(--hs-accent)";
const accentInk = "var(--hs-accent-ink)"; // the accent as a mark on a cream ground
const soft = "var(--hs-accent-soft)";
const surface = "var(--hs-surface)";

const base = "pointer-events-none absolute left-1/2 top-0 h-full -translate-x-1/2";
const square: CSSProperties = { aspectRatio: "1 / 1" };

/* Every scene is lit from the upper left, so shadows fall lower-right. */
const iconShadow = "drop-shadow(4px 6px 10px rgba(27,26,23,0.18))";
const propShadow = "drop-shadow(4px 6px 10px rgba(27,26,23,0.14))";

/** The contact shadow every prop and Spot stand on: nudged right, like the light. */
function Ground({ cx = 104, cy = 170, rx = 58 }: { cx?: number; cy?: number; rx?: number }) {
  return <ellipse cx={cx} cy={cy} rx={rx} ry="6" fill={line} opacity="0.55" />;
}

/** 404: a clay stake tipped over, plus three pebbles trailing away. */
export function TippedStake() {
  return (
    <svg viewBox="0 0 200 200" className={base} style={square} aria-hidden="true">
      <Ground cy={168} rx={62} />
      <g transform="rotate(-28 150 150)" style={{ filter: propShadow }}>
        <rect x="143" y="86" width="14" height="80" rx="7" fill={cream} />
        <rect x="132" y="80" width="36" height="20" rx="10" fill={accent} />
        <rect x="140" y="84" width="8" height="4" rx="2" fill={surface} opacity="0.6" />
      </g>
      <circle cx="58" cy="150" r="7" fill={cream} />
      <circle cx="38" cy="160" r="5.5" fill={cream} opacity="0.8" />
      <circle cx="22" cy="172" r="4" fill={cream} opacity="0.55" />
    </svg>
  );
}

/** Success: a rounded clay tile with the tick pressed into it. */
export function TickTile() {
  return (
    <svg viewBox="0 0 200 200" className={base} style={square} aria-hidden="true">
      <Ground cy={170} />
      <g transform="translate(138 36)" style={{ filter: propShadow }}>
        <rect x="-28" y="-28" width="56" height="56" rx="12" fill={cream} />
        {/* 1 px lighter top edge, so the tile reads as clay lit from above */}
        <path
          d="M-16 -28 H16 A12 12 0 0 1 28 -16 V-14 A12 12 0 0 0 16 -26 H-16 A12 12 0 0 0 -28 -14 V-16 A12 12 0 0 1 -16 -28 Z"
          fill={surface}
          opacity="0.55"
        />
        <path
          d="M-12 1 L-3 10 L13 -9"
          fill="none"
          stroke={accentInk}
          strokeWidth="5.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
    </svg>
  );
}

/** Onboarding: a soft doorway arch behind Spot, 60% of the box height. */
export function Doorway() {
  /* floor at y=176, apex at y=56: 120 of the 200-unit box = 60%. */
  return (
    <svg viewBox="0 0 200 200" className={base} style={square} aria-hidden="true">
      <path d="M46 176 V110 A54 54 0 0 1 154 110 V176 Z" fill={cream} />
      <path d="M58 176 V110 A42 42 0 0 1 142 110 V176 Z" fill={soft} opacity="0.7" />
      <rect x="30" y="172" width="140" height="8" rx="4" fill={line} />
    </svg>
  );
}

/** Offline: a dimmed window frame and a faint dashed ring. */
export function DimWindow() {
  return (
    <svg viewBox="0 0 200 200" className={base} style={square} aria-hidden="true">
      <circle
        cx="100"
        cy="104"
        r="80"
        fill="none"
        stroke={line}
        strokeWidth="2"
        strokeDasharray="4 10"
        strokeLinecap="round"
      />
      <g transform="translate(146 40)" style={{ filter: propShadow }}>
        <rect x="-22" y="-26" width="44" height="52" rx="12" fill={cream} />
        <rect x="-15" y="-19" width="30" height="38" rx="8" fill={line} />
        <rect x="-1.5" y="-19" width="3" height="38" fill={cream} />
        <rect x="-15" y="-1.5" width="30" height="3" fill={cream} />
      </g>
      <Ground cy={170} />
    </svg>
  );
}

/**
 * Empty results: one large rounded clay disc behind Spot, pressed slightly into
 * the ground. Matte, never translucent, and deliberately not a magnifying glass.
 */
export function ClayDisc() {
  return (
    <svg viewBox="0 0 200 200" className={base} style={square} aria-hidden="true">
      <Ground cy={172} rx={54} />
      <g style={{ filter: propShadow }}>
        <circle cx="100" cy="92" r="72" fill={cream} />
        {/* the recess: a shaded rim on the upper left, the cream face lit lower-right */}
        <circle cx="100" cy="92" r="54" fill={line} opacity="0.5" />
        <circle cx="101.6" cy="93.6" r="53" fill={cream} />
      </g>
    </svg>
  );
}

/** No notifications: a folded blanket for the bell to lie on. */
export function FoldedBlanket() {
  return (
    <svg viewBox="0 0 200 200" className={base} style={square} aria-hidden="true">
      <Ground cy={172} />
      <g style={{ filter: propShadow }}>
        <rect x="92" y="150" width="76" height="16" rx="8" fill={cream} />
        <rect x="98" y="138" width="66" height="15" rx="7.5" fill={cream} />
        <rect x="104" y="127" width="55" height="14" rx="7" fill={cream} />
        {/* the folds: a hair of shade where each layer meets the next */}
        <rect x="98" y="151" width="66" height="2" rx="1" fill={line} opacity="0.7" />
        <rect x="104" y="140" width="55" height="2" rx="1" fill={line} opacity="0.7" />
      </g>
    </svg>
  );
}

/**
 * The same square, height-driven box the SVG props are drawn in, so the clay
 * cut-outs keep their place against the props whether the art box is the 4:5
 * panel or the 3:2 mobile band.
 */
export function PropStage({ children }: { children: ReactNode }) {
  return (
    <div className={base} style={square}>
      {children}
    </div>
  );
}

/** Plain floor shadow for scenes that only use webp icons. */
export function Floor() {
  return (
    <svg viewBox="0 0 200 200" className={base} style={square} aria-hidden="true">
      <Ground cy={170} />
    </svg>
  );
}

/**
 * A single transparent clay icon from /assets/icons, with a CSS shadow.
 * Icons float over the scene by default; `inFlow` drops that for the ones that
 * sit inside a tile and are centred by their parent.
 */
export function ClayIcon({
  name,
  size = 40,
  inFlow = false,
  className,
  style,
}: {
  name: string;
  size?: number;
  inFlow?: boolean;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={`/assets/icons/${name}-256.webp`}
      alt=""
      width={size}
      height={size}
      draggable={false}
      className={`pointer-events-none select-none ${inFlow ? "" : "absolute"} ${className ?? ""}`}
      style={{ filter: iconShadow, ...style }}
    />
  );
}
