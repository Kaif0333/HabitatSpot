import { Favicon, LogoMark, Wordmark } from "./LogoMark";

/** Gallery stage for the logo system: tints, wordmark and favicon sizes. */
export function LogoSystemDemo() {
  return (
    <div className="flex w-full flex-col items-center gap-6">
      <div className="grid grid-cols-3 gap-3">
        <Tile label="Mode accent" className="bg-hs-surface border border-hs-line text-hs-accent">
          <LogoMark size={56} title="HabitatSpot mark, accent" />
        </Tile>
        <Tile label="Charcoal" className="bg-(--hs-cream) text-(--hs-charcoal)">
          <LogoMark size={56} title="HabitatSpot mark, charcoal" />
        </Tile>
        <Tile label="White on contrast" className="text-white" style={{ background: "var(--hs-charcoal)" }}>
          <LogoMark size={56} title="HabitatSpot mark, white" />
        </Tile>
      </div>

      <div className="text-hs-ink">
        <Wordmark size={32} />
      </div>

      <div className="flex items-end gap-5 rounded-2xl border border-hs-line bg-hs-surface px-5 py-3 text-(--hs-charcoal) dark:text-white">
        {[16, 32, 48].map((s) => (
          <div key={s} className="flex flex-col items-center gap-2">
            <Favicon size={s} title={`Favicon ${s} px`} />
            <span className="hs-tabular text-[11px] text-hs-muted">{s}</span>
          </div>
        ))}
        <span className="pb-4 text-[11px] text-hs-muted">favicon</span>
      </div>
    </div>
  );
}

function Tile({
  label,
  className = "",
  style,
  children,
}: {
  label: string;
  className?: string;
  style?: React.CSSProperties;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-2">
      <div className={`grid size-24 place-items-center rounded-[22px] ${className}`} style={style}>
        {children}
      </div>
      <span className="text-[11px] text-hs-muted">{label}</span>
    </div>
  );
}
