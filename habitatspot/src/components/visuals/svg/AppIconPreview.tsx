import { LogoMark } from "./LogoMark";

/**
 * Squircle app-icon preview. The squircle is a CSS mask (superellipse path),
 * the background is a vertical --hs-ground → --hs-ground-2 gradient with a
 * soft inner light along the top edge. The mark is the master LogoMark.
 * TODO: export public/icon-512.png + maskable-512.png from this exact composition (script, not by hand).
 */

// Superellipse (iOS-style) in a 100x100 box.
const SQUIRCLE =
  "M50 0C10.5 0 0 10.5 0 50s10.5 50 50 50 50-10.5 50-50S89.5 0 50 0Z";
const MASK = `url("data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><path d='${SQUIRCLE}'/></svg>`,
)}")`;

export function AppIcon({ size = 96, label }: { size?: number; label?: string }) {
  return (
    <div
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      style={{
        width: size,
        height: size,
        filter: "drop-shadow(0 1px 1px rgba(27,26,23,0.08)) drop-shadow(0 8px 18px rgba(27,26,23,0.16))",
      }}
    >
      <div
        className="grid h-full w-full place-items-center text-hs-accent"
        style={{
          WebkitMaskImage: MASK,
          maskImage: MASK,
          WebkitMaskSize: "100% 100%",
          maskSize: "100% 100%",
          background: "linear-gradient(180deg, var(--hs-ground) 0%, var(--hs-ground-2) 100%)",
          boxShadow: `inset 0 ${Math.max(1, size * 0.012)}px 0 rgba(255,255,255,0.75), inset 0 ${-size * 0.02}px ${size * 0.08}px rgba(27,26,23,0.06)`,
        }}
      >
        <LogoMark
          size={size * 0.58}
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
