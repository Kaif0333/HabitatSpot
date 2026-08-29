import Image from "next/image";

/**
 * No-photo placeholders: flat neutral tile, faint diagonal texture, the mode's
 * clay icon at 96 px with a CSS shadow, and a dotted baseline. The label is
 * real text (never inside the image).
 */

export type NoPhotoKind = "stay" | "buy" | "jobs";

const ICON: Record<NoPhotoKind, { src: string; alt: string; title: string }> = {
  stay: { src: "/assets/icons/shared-icon-house-256.webp", alt: "", title: "Stay room" },
  buy: { src: "/assets/icons/shared-icon-pin-256.webp", alt: "", title: "Buy plot" },
  jobs: { src: "/assets/icons/shared-icon-briefcase-256.webp", alt: "", title: "Jobs employer" },
};

export function NoPhotoCard({
  kind,
  ratio = "4/3",
  label = "No photo yet",
  className = "",
}: {
  kind: NoPhotoKind;
  ratio?: "4/3" | "1/1";
  label?: string;
  className?: string;
}) {
  const icon = ICON[kind];
  return (
    <div
      role="img"
      aria-label={`${icon.title}: ${label}`}
      className={`relative flex w-full flex-col items-center justify-center gap-3 overflow-hidden rounded-[20px] bg-hs-ground-2 ${className}`}
      style={{
        aspectRatio: ratio,
        backgroundImage:
          "repeating-linear-gradient(135deg, rgba(27,26,23,0.04) 0 2px, transparent 2px 10px)",
      }}
    >
      {/* Tiny webp; eager so the icon is there at first paint instead of popping in after the tile. */}
      <Image
        src={icon.src}
        alt={icon.alt}
        width={96}
        height={96}
        loading="eager"
        className="size-24 select-none"
        style={{ filter: "drop-shadow(0 2px 2px rgba(27,26,23,0.10)) drop-shadow(0 10px 16px rgba(27,26,23,0.16))" }}
        draggable={false}
      />
      <div className="flex w-[62%] flex-col items-center gap-1.5">
        <svg viewBox="0 0 100 2" preserveAspectRatio="none" className="h-0.5 w-full" aria-hidden="true">
          <line x1={0} y1={1} x2={100} y2={1} stroke="var(--hs-muted)" strokeWidth={2} strokeDasharray="0.01 3.5" strokeLinecap="round" vectorEffect="non-scaling-stroke" opacity={0.6} />
        </svg>
        <span className="text-[12px] text-hs-muted">{label}</span>
      </div>
    </div>
  );
}

/** Gallery stage: the three tiles. */
export function NoPhotoCards() {
  return (
    <div className="grid w-full max-w-2xl grid-cols-3 gap-4">
      {(["stay", "buy", "jobs"] as const).map((k) => (
        <div key={k} className="flex flex-col items-center gap-2">
          <NoPhotoCard kind={k} />
          <span className="text-[11px] text-hs-muted">{ICON[k].title}</span>
        </div>
      ))}
    </div>
  );
}
