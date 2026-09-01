"use client";

import type { CSSProperties } from "react";

/**
 * Small SVG "ground" props that sit around Spot in each scene.
 * Every colour comes from an hs token, so props re-tint with the mode and theme.
 * All props share a 200x200 viewBox and are placed absolutely inside the art box.
 */

const cream = "var(--hs-ground-2)";
const line = "var(--hs-line)";
const accent = "var(--hs-accent)";
const soft = "var(--hs-accent-soft)";
const surface = "var(--hs-surface)";
const onAccent = "var(--hs-on-accent)"; // ink on a solid accent fill

const base = "pointer-events-none absolute inset-0 h-full w-full";

/** 404: a clay stake tipped over, plus three pebbles trailing away. */
export function TippedStake() {
  return (
    <svg viewBox="0 0 200 200" className={base} aria-hidden="true">
      <ellipse cx="100" cy="168" rx="62" ry="7" fill={line} opacity="0.55" />
      <g transform="rotate(-28 150 150)">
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

/** Success: a plump clay disc in the mode accent with a drawn tick. */
export function TickDisc() {
  return (
    <svg viewBox="0 0 200 200" className={base} aria-hidden="true">
      <ellipse cx="100" cy="170" rx="58" ry="6" fill={line} opacity="0.55" />
      <g transform="translate(138 34)">
        <circle cx="0" cy="0" r="28" fill={accent} />
        <circle cx="-3" cy="-3" r="28" fill={surface} opacity="0.12" />
        <path
          d="M-11 1 L-3 9 L12 -8"
          fill="none"
          stroke={onAccent}
          strokeWidth="5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
    </svg>
  );
}

/** Onboarding: a soft doorway arch behind Spot. */
export function Doorway() {
  return (
    <svg viewBox="0 0 200 200" className={base} aria-hidden="true">
      <path d="M46 176 V90 A54 54 0 0 1 154 90 V176 Z" fill={cream} />
      <path d="M58 176 V94 A42 42 0 0 1 142 94 V176 Z" fill={soft} opacity="0.7" />
      <rect x="30" y="172" width="140" height="8" rx="4" fill={line} />
    </svg>
  );
}

/** Offline: a dimmed window frame and a faint dashed ring. */
export function DimWindow() {
  return (
    <svg viewBox="0 0 200 200" className={base} aria-hidden="true">
      <circle
        cx="100"
        cy="104"
        r="86"
        fill="none"
        stroke={line}
        strokeWidth="2"
        strokeDasharray="4 10"
        strokeLinecap="round"
      />
      <g transform="translate(146 40)">
        <rect x="-22" y="-26" width="44" height="52" rx="12" fill={cream} />
        <rect x="-15" y="-19" width="30" height="38" rx="8" fill={line} />
        <rect x="-1.5" y="-19" width="3" height="38" fill={cream} />
        <rect x="-15" y="-1.5" width="30" height="3" fill={cream} />
      </g>
      <ellipse cx="100" cy="170" rx="58" ry="6" fill={line} opacity="0.55" />
    </svg>
  );
}

/** Plain floor shadow for scenes that only use webp icons. */
export function Floor() {
  return (
    <svg viewBox="0 0 200 200" className={base} aria-hidden="true">
      <ellipse cx="100" cy="170" rx="58" ry="6" fill={line} opacity="0.55" />
    </svg>
  );
}

const iconShadow = "drop-shadow(0 6px 10px rgba(27,26,23,0.18))";

/** A single transparent clay icon from /assets/icons, with a CSS shadow. */
export function ClayIcon({
  name,
  size = 40,
  className,
  style,
  faded,
}: {
  name: string;
  size?: number;
  className?: string;
  style?: CSSProperties;
  faded?: boolean;
}) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={`/assets/icons/${name}-256.webp`}
      alt=""
      width={size}
      height={size}
      draggable={false}
      className={`pointer-events-none absolute select-none ${className ?? ""}`}
      style={{ filter: faded ? "none" : iconShadow, opacity: faded ? 0.38 : 1, ...style }}
    />
  );
}

/** Empty results: a ring of the mode's category icons, faded, around Spot. */
export function IconRing({ names }: { names: string[] }) {
  const count = names.length;
  return (
    <>
      {names.map((n, i) => {
        const a = (-90 + (360 / count) * i) * (Math.PI / 180);
        const r = 44;
        const x = 50 + r * Math.cos(a);
        const y = 52 + r * Math.sin(a);
        return (
          <ClayIcon
            key={n}
            name={n}
            size={34}
            faded
            style={{ left: `${x}%`, top: `${y}%`, transform: "translate(-50%, -50%)" }}
          />
        );
      })}
    </>
  );
}
