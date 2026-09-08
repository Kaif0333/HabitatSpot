import type { ReactNode } from "react";
import { LogoMark } from "./LogoMark";

/**
 * Squircle app-icon face. The squircle is a CSS mask (superellipse path), the
 * ground is a vertical --hs-ground → --hs-ground-2 gradient and the mark is the
 * master LogoMark.
 *
 * On screen the face carries a hairline inner light and a soft drop shadow so
 * it reads as a tile. Every EXPORTED icon (shape="square", or shadow={false})
 * drops both: the card asks for a flat gradient with no vignette, because the
 * OS adds its own mask, shadow and highlight.
 *
 * This flat face is also the documented no-WebGL fallback for AppIcon3D, so the
 * icon is never missing on a machine without WebGL.
 */

// Superellipse (iOS-style) in a 100x100 box.
export const SQUIRCLE =
  "M50 0C10.5 0 0 10.5 0 50s10.5 50 50 50 50-10.5 50-50S89.5 0 50 0Z";
export const SQUIRCLE_MASK = `url("data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><path d='${SQUIRCLE}'/></svg>`,
)}")`;

export type AppIconProps = {
  size?: number;
  label?: string;
  /**
   * "squircle" (default) cuts the superellipse. "square" is the same face
   * full-bleed, for platforms that apply their own mask (apple-touch-icon,
   * maskable PWA icon, App Store master).
   */
  shape?: "squircle" | "square";
  /** Outer drop shadow: on in the UI, off for icon PNGs (the OS adds its own). */
  shadow?: boolean;
  /**
   * Mark height as a fraction of the icon. The SVG box is taller than the pin
   * (22.5 of 24 units), so a VISIBLE pin at 56% of the canvas needs 0.597.
   */
  mark?: number;
};

/** The icon ground: masked squircle, flat neutral gradient, optional tile light. */
export function IconGround({
  size,
  shape = "squircle",
  shadow = true,
  children,
  label,
}: {
  size: number;
  shape?: "squircle" | "square";
  shadow?: boolean;
  children: ReactNode;
  label?: string;
}) {
  const masked = shape === "squircle";
  // Exported faces are flat: no inset top line, no bottom vignette.
  const flat = shape === "square" || !shadow;
  return (
    <div
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      style={{
        width: size,
        height: size,
        filter: shadow
          ? "drop-shadow(0 1px 1px rgba(27,26,23,0.08)) drop-shadow(0 8px 18px rgba(27,26,23,0.16))"
          : undefined,
      }}
    >
      <div
        className="grid h-full w-full place-items-center text-hs-accent"
        style={{
          WebkitMaskImage: masked ? SQUIRCLE_MASK : undefined,
          maskImage: masked ? SQUIRCLE_MASK : undefined,
          WebkitMaskSize: masked ? "100% 100%" : undefined,
          maskSize: masked ? "100% 100%" : undefined,
          background: "linear-gradient(180deg, var(--hs-ground) 0%, var(--hs-ground-2) 100%)",
          boxShadow: flat
            ? undefined
            : `inset 0 ${Math.max(1, size * 0.012)}px 0 rgba(255,255,255,0.75), inset 0 ${-size * 0.02}px ${size * 0.08}px rgba(27,26,23,0.06)`,
        }}
      >
        {children}
      </div>
    </div>
  );
}

export function AppIcon({
  size = 96,
  label,
  shape = "squircle",
  shadow = true,
  mark = 0.58,
}: AppIconProps) {
  return (
    <IconGround size={size} shape={shape} shadow={shadow} label={label}>
      <LogoMark
        size={size * mark}
        style={{ filter: "drop-shadow(0 1px 1px rgba(27,26,23,0.12))" }}
      />
    </IconGround>
  );
}

/** Gallery stage: three sizes side by side. */
export function AppIconPreview() {
  return (
    <div className="flex items-end gap-8">
      {[
        { s: 180, l: "180" },
        { s: 96, l: "96" },
        { s: 48, l: "48" },
      ].map(({ s, l }) => (
        <div key={s} className="flex flex-col items-center gap-3">
          <AppIcon size={s} label={`HabitatSpot app icon, ${l} px`} />
          <span className="hs-tabular text-[11px] text-hs-muted">{l}</span>
        </div>
      ))}
    </div>
  );
}
