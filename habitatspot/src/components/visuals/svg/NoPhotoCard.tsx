"use client";

import { useState } from "react";
import Image from "next/image";
import { useMode } from "@/components/mode/ModeProvider";
import { ClayTintOverlay } from "./ClayDefs";

/**
 * No-photo placeholders: a flat neutral tile, a faint diagonal texture, the
 * kind's clay icon at 28 % of the tile height with a soft shadow, and a dotted
 * baseline. The label is real text and never sits inside the image.
 *
 * The neutral follows the KIND, not the page: a Buy card in a Stay list still
 * shows the Buy stone tile. Mode tokens are scoped on `:root[data-mode]`, so a
 * nested `data-mode` would not re-scope them; the tile therefore carries its own
 * `--hs-nophoto-bg` per kind, for light and dark.
 *
 * Pass `photo` and the real picture fades in over the placeholder in 200 ms,
 * with the tile still underneath so the layout never jumps.
 */

export type NoPhotoKind = "stay" | "buy" | "jobs";
export type NoPhotoRatio = "4/3" | "1/1" | "4/5";

type IconSpec = { src: string; alt: string; title: string; tint?: string };

const ICON: Record<NoPhotoKind, IconSpec> = {
  // The house is drawn in the Stay accent already, so only Buy and Jobs need a tint.
  stay: { src: "/assets/icons/shared-icon-house-512.webp", alt: "", title: "Stay room" },
  buy: { src: "/assets/icons/shared-icon-pin-512.webp", alt: "", title: "Buy plot", tint: "#2A9D8F" },
  jobs: { src: "/assets/icons/shared-icon-briefcase-512.webp", alt: "", title: "Jobs employer", tint: "#7B61FF" },
};

/** Per-kind neutrals, light then dark — the Blueprint hexes, not the page tokens. */
const TILE_STYLES = `
[data-nophoto="stay"]{--hs-nophoto-bg:#efe6da}
[data-nophoto="buy"]{--hs-nophoto-bg:#d9d4c7}
[data-nophoto="jobs"]{--hs-nophoto-bg:#e3e8f2}
.dark [data-nophoto="stay"]{--hs-nophoto-bg:#211d19}
.dark [data-nophoto="buy"]{--hs-nophoto-bg:#1a211d}
.dark [data-nophoto="jobs"]{--hs-nophoto-bg:#191c2c}
`;

export function NoPhotoCard({
  kind,
  ratio = "4/3",
  label = "No photo yet",
  className = "",
  photo,
  withCaption = true,
}: {
  kind: NoPhotoKind;
  ratio?: NoPhotoRatio;
  label?: string;
  className?: string;
  /** the real picture; it crossfades in on load and the tile stays underneath */
  photo?: { src: string; alt: string; sizes?: string };
  /** false for the static exports, where the words live outside the image */
  withCaption?: boolean;
}) {
  const { reducedMotion } = useMode();
  const [loaded, setLoaded] = useState(false);
  const icon = ICON[kind];
  return (
    <div
      data-nophoto={kind}
      role={photo ? undefined : "img"}
      aria-label={photo ? undefined : `${icon.title}: ${label}`}
      className={`relative flex w-full flex-col items-center justify-center gap-3 overflow-hidden ${className}`}
      style={{
        aspectRatio: ratio,
        borderRadius: "var(--hs-radius-photo)",
        background: "var(--hs-nophoto-bg)",
        backgroundImage:
          "repeating-linear-gradient(135deg, color-mix(in oklab, var(--hs-ink) 4%, transparent) 0 2px, transparent 2px 10px)",
      }}
    >
      <style href="hs-no-photo" precedence="default">
        {TILE_STYLES}
      </style>

      {/* 28 % of the tile height, square, so the icon scales with the card. */}
      <div
        className="relative aspect-square select-none"
        style={{ height: "28%", filter: "drop-shadow(0 2px 2px rgba(27,26,23,0.10)) drop-shadow(0 10px 16px rgba(27,26,23,0.16))" }}
      >
        <Image
          src={icon.src}
          alt={icon.alt}
          fill
          sizes="(max-width: 768px) 30vw, 240px"
          className="object-contain"
          draggable={false}
        />
        {icon.tint ? <ClayTintOverlay src={icon.src} tint={icon.tint} /> : null}
      </div>

      {withCaption ? (
        <div className="flex w-[62%] flex-col items-center gap-1.5">
          <svg viewBox="0 0 100 2" preserveAspectRatio="none" className="h-0.5 w-full" aria-hidden="true">
            <line
              x1={0}
              y1={1}
              x2={100}
              y2={1}
              stroke="var(--hs-muted)"
              strokeWidth={2}
              strokeDasharray="0.01 3.5"
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
              opacity={0.6}
            />
          </svg>
          <span className="text-[12px] text-hs-muted">{label}</span>
        </div>
      ) : null}

      {photo ? (
        <Image
          src={photo.src}
          alt={photo.alt}
          fill
          sizes={photo.sizes ?? "(max-width: 768px) 100vw, 33vw"}
          className="absolute inset-0 object-cover"
          onLoad={() => setLoaded(true)}
          style={{
            opacity: loaded ? 1 : 0,
            transition: reducedMotion ? "none" : "opacity 200ms var(--hs-ease-out)",
          }}
        />
      ) : null}
    </div>
  );
}

/** Gallery stage: the three tiles, then the three ratios. */
export function NoPhotoCards() {
  return (
    <div className="flex w-full max-w-2xl flex-col items-center gap-5">
      <div className="grid w-full grid-cols-3 gap-4">
        {(["stay", "buy", "jobs"] as const).map((k) => (
          <div key={k} className="flex flex-col items-center gap-2">
            <NoPhotoCard kind={k} />
            <span className="text-[11px] text-hs-muted">{ICON[k].title}</span>
          </div>
        ))}
      </div>
      <div className="grid w-full max-w-md grid-cols-3 items-end gap-4">
        {(["4/3", "1/1", "4/5"] as const).map((r) => (
          <div key={r} className="flex flex-col items-center gap-2">
            <NoPhotoCard kind="stay" ratio={r} />
            <span className="hs-tabular text-[11px] text-hs-muted">{r.replace("/", ":")}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
