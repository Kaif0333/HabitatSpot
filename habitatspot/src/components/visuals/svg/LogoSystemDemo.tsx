import { Favicon, LOGO_CHARCOAL, LOGO_WHITE, LogoMark, Wordmark } from "./LogoMark";

/** Gallery stage for the logo system: tints, wordmark and favicon sizes. */
export function LogoSystemDemo() {
  return (
    <div className="flex w-full flex-col items-center gap-6">
      <div className="grid grid-cols-3 gap-3">
        <Tile label="Mode accent" className="bg-hs-surface border border-hs-line text-hs-accent">
          <LogoMark size={56} title="HabitatSpot mark, accent" />
        </Tile>
        {/* The mono mark is the logo card's #2B2B2B — the same fill the tab icon
            and the ICO carry, so this tile and the favicon strip below match. */}
        <Tile label="Charcoal" className="bg-(--hs-cream)" style={{ color: LOGO_CHARCOAL }}>
          <LogoMark size={56} title="HabitatSpot mark, charcoal" />
        </Tile>
        <Tile label="White on contrast" style={{ background: "var(--hs-charcoal)", color: LOGO_WHITE }}>
          <LogoMark size={56} title="HabitatSpot mark, white" />
        </Tile>
      </div>

      <div className="text-hs-ink">
        <Wordmark size={32} />
      </div>

      {/* The card's two test grounds: cream and cobalt, charcoal mark then white mark. */}
      <div className="flex flex-wrap items-start justify-center gap-4">
        <FaviconStrip
          note="on cream"
          style={{ background: "#faf6f0", color: LOGO_CHARCOAL }} /* the card's fixed cream test ground, in both themes */
          className="border border-hs-line"
        />
        <FaviconStrip note="on cobalt" style={{ background: "var(--hs-here)", color: LOGO_WHITE }} />
      </div>
    </div>
  );
}

function FaviconStrip({
  note,
  className = "",
  style,
}: {
  note: string;
  className?: string;
  style?: React.CSSProperties;
}) {
  return (
    <div className={`flex items-end gap-5 rounded-2xl px-5 py-3 ${className}`} style={style}>
      {[16, 32, 48].map((s) => (
        <div key={s} className="flex flex-col items-center gap-2">
          <Favicon size={s} title={`Favicon ${s} px ${note}`} />
          <span className="hs-tabular text-[12px]">{s}</span>
        </div>
      ))}
      <span className="pb-4 text-[12px]">{note}</span>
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
