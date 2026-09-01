import { LogoMark } from "./LogoMark";

/**
 * Squircle app-icon preview. The squircle is a CSS mask (superellipse path),
 * the background is a vertical --hs-ground → --hs-ground-2 gradient with a
 * soft inner light along the top edge. The mark is the master LogoMark.
 *
 * The PNG exports in public/icons and public/splash are screenshots of this
 * exact component (see scripts/export-icons.mjs and docs/icon-export.md), so
 * the icon on a phone's home screen is never a hand-redrawn copy.
 */

// Superellipse (iOS-style) in a 100x100 box.
const SQUIRCLE =
  "M50 0C10.5 0 0 10.5 0 50s10.5 50 50 50 50-10.5 50-50S89.5 0 50 0Z";
const MASK = `url("data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><path d='${SQUIRCLE}'/></svg>`,
)}")`;

type AppIconProps = {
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
  /** Mark height as a fraction of the icon. 0.58 in the UI; 0.56 for the maskable export. */
  mark?: number;
};

export function AppIcon({
  size = 96,
  label,
  shape = "squircle",
  shadow = true,
  mark = 0.58,
}: AppIconProps) {
  const masked = shape === "squircle";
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
          WebkitMaskImage: masked ? MASK : undefined,
          maskImage: masked ? MASK : undefined,
          WebkitMaskSize: masked ? "100% 100%" : undefined,
          maskSize: masked ? "100% 100%" : undefined,
          background: "linear-gradient(180deg, var(--hs-ground) 0%, var(--hs-ground-2) 100%)",
          boxShadow: `inset 0 ${Math.max(1, size * 0.012)}px 0 rgba(255,255,255,0.75), inset 0 ${-size * 0.02}px ${size * 0.08}px rgba(27,26,23,0.06)`,
        }}
      >
        <LogoMark
          size={size * mark}
          style={{ filter: "drop-shadow(0 1px 1px rgba(27,26,23,0.12))" }}
        />
      </div>
    </div>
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
