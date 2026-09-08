import { ARCH_PATH, PIN_HEAD, PIN_SOLID_PATH } from "./LogoMark";

/**
 * Map marker set on a 32 px grid. Every marker is the logo silhouette with the
 * doorway arch laid back in as a light inlay, so a pin on the map is the brand
 * mark rather than a generic teardrop.
 *
 * Colour comes only from tokens: the pin body is --hs-map-pin (the brand hex per
 * mode) so a Buy pin stays #2A9D8F while Buy buttons keep the darker, accessible
 * --hs-accent. Charcoal and white variants exist for mini-maps and dark tiles.
 * Hover = 2 px lift; selected = scale 1.2 on the spring, with a deeper shadow.
 * The "you are here" ring is cobalt in every mode and pulses with CSS;
 * reduced motion leaves everything static.
 */

const G = 32;
const S = G / PIN_HEAD.grid; // 24-grid → 32-grid
const SHADOW = "drop-shadow(0 1px 1px rgba(27,26,23,0.12)) drop-shadow(0 3px 6px rgba(27,26,23,0.18))";
const SHADOW_HOVER = "drop-shadow(0 2px 2px rgba(27,26,23,0.12)) drop-shadow(0 8px 14px rgba(27,26,23,0.22))";
const SHADOW_SELECTED = "drop-shadow(0 3px 3px rgba(27,26,23,0.14)) drop-shadow(0 12px 20px rgba(27,26,23,0.26))";

/** Pin body / inlay pairs. The arch inlay always flips to the opposite tone. */
export type PinTone = "mode" | "charcoal" | "white";

function toneColours(tone: PinTone): { body: string; inlay: string } {
  switch (tone) {
    case "charcoal":
      return { body: "var(--hs-map-pin-charcoal)", inlay: "#fff" };
    case "white":
      return { body: "#fff", inlay: "var(--hs-map-pin-charcoal)" };
    default:
      return { body: "var(--hs-map-pin)", inlay: "#fff" };
  }
}

function star(cx: number, cy: number, r1: number, r2: number) {
  const pts: string[] = [];
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? r1 : r2;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    pts.push(`${(cx + r * Math.cos(a)).toFixed(2)} ${(cy + r * Math.sin(a)).toFixed(2)}`);
  }
  return `M${pts.join("L")}Z`;
}

const PIN_STYLES = `
.hs-pin{display:inline-grid;place-items:center;background:none;border:0;padding:2px;border-radius:12px;cursor:pointer;color:inherit;
  transition:transform var(--hs-dur-fast) var(--hs-ease-out)}
.hs-pin>svg{filter:${SHADOW};transition:filter var(--hs-dur-fast) var(--hs-ease-out)}
.hs-pin:not([data-selected="true"]):hover,.hs-pin:not([data-selected="true"]):focus-visible{transform:translateY(-2px)}
.hs-pin:not([data-selected="true"]):hover>svg,.hs-pin:not([data-selected="true"]):focus-visible>svg{filter:${SHADOW_HOVER}}
.hs-pin[data-selected="true"]{transform:scale(1.2);transition-timing-function:var(--hs-ease-spring)}
.hs-pin[data-selected="true"]>svg{filter:${SHADOW_SELECTED}}
.hs-pin:focus-visible{outline:2px solid var(--hs-accent-2);outline-offset:2px}
@keyframes hs-pin-pulse{0%{transform:scale(.55);opacity:.55}70%{transform:scale(1);opacity:0}100%{transform:scale(1);opacity:0}}
.hs-pin-ring{transform-origin:center;transform-box:fill-box;animation:hs-pin-pulse 2s var(--hs-ease-out) infinite}
@media (prefers-reduced-motion:reduce){.hs-pin-ring{animation:none;opacity:.22;transform:scale(.85)}
  .hs-pin,.hs-pin>svg{transition:none}}
`;

export function PinStyles() {
  return <style href="hs-map-pins" precedence="default">{PIN_STYLES}</style>;
}

type Common = {
  size?: number;
  label: string;
  onClick?: () => void;
  /** omit for a plain marker; pass a boolean to make it a selectable pin */
  selected?: boolean;
};

/** Shared button shell so every pin gets the same hover / selected behaviour. */
function PinButton({
  label,
  onClick,
  selected,
  children,
}: {
  label: string;
  onClick?: () => void;
  selected?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      className="hs-pin"
      aria-label={label}
      aria-pressed={selected}
      data-selected={selected ? "true" : undefined}
      onClick={onClick}
    >
      {children}
    </button>
  );
}

/**
 * Bare marker artwork: no button, no hover, no baked shadow. This is what the
 * MapLibre sprite is rasterised from, and what the interactive pins wrap.
 */
export function PinArt({ size = 40, tone = "mode" }: { size?: number; tone?: PinTone }) {
  const c = toneColours(tone);
  return (
    <svg viewBox={`0 0 ${G} ${G}`} width={size} height={size} aria-hidden="true">
      <g transform={`scale(${S})`}>
        <path d={PIN_SOLID_PATH} fill={c.body} />
        <path d={ARCH_PATH} fill={c.inlay} />
      </g>
    </svg>
  );
}

/** Spotlight artwork: the same silhouette with a star instead of the arch. */
export function FeaturedArt({ size = 40, tone = "charcoal" }: { size?: number; tone?: PinTone }) {
  const c = toneColours(tone);
  const starFill = tone === "mode" ? "#fff" : "var(--hs-map-pin)";
  return (
    <svg viewBox={`0 0 ${G} ${G}`} width={size} height={size} aria-hidden="true">
      <g transform={`scale(${S})`}>
        <path d={PIN_SOLID_PATH} fill={c.body} />
        <path d={star(PIN_HEAD.cx, PIN_HEAD.cy + 0.3, 4.2, 1.9)} fill={starFill} strokeLinejoin="round" />
      </g>
    </svg>
  );
}

/** Cluster artwork: accent disc with the count in tabular figures. */
export function ClusterArt({ size = 40, count }: { size?: number; count: number }) {
  const text = count > 99 ? "99+" : String(count);
  return (
    <svg viewBox={`0 0 ${G} ${G}`} width={size} height={size} aria-hidden="true">
      <circle cx={16} cy={16} r={13.5} fill="var(--hs-accent)" />
      <circle cx={16} cy={16} r={13.5} fill="none" stroke="rgba(255,255,255,0.35)" strokeWidth={1.5} />
      <text
        x={16}
        y={16}
        textAnchor="middle"
        dominantBaseline="central"
        fill="var(--hs-on-accent)"
        fontSize={text.length > 2 ? 10 : 12}
        fontWeight={600}
        className="hs-tabular"
        fontFamily="var(--font-geist-sans), system-ui, sans-serif"
      >
        {text}
      </text>
    </svg>
  );
}

/** "You are here" artwork: cobalt dot, white rim, the ring that pulses in the UI. */
export function HereArt({ size = 40 }: { size?: number }) {
  return (
    <svg viewBox={`0 0 ${G} ${G}`} width={size} height={size} aria-hidden="true">
      <circle className="hs-pin-ring" cx={16} cy={16} r={14} fill="var(--hs-here)" />
      <circle cx={16} cy={16} r={7} fill="#fff" />
      <circle cx={16} cy={16} r={5} fill="var(--hs-here)" />
    </svg>
  );
}

/** Listing pin: the mark in the mode's pin colour with a light arch inlay. */
export function ListingPin({ size = 40, label, onClick, selected, tone = "mode" }: Common & { tone?: PinTone }) {
  return (
    <PinButton label={label} onClick={onClick} selected={selected}>
      <PinArt size={size} tone={tone} />
    </PinButton>
  );
}

/**
 * Spotlight pin: the charcoal body carries a small star in the mode's pin
 * colour, so a promoted listing never reads as an ordinary one — the Buy
 * listing pin and this pin can no longer share a hex.
 */
export function FeaturedPin({ size = 40, label, onClick, selected, tone = "charcoal" }: Common & { tone?: PinTone }) {
  return (
    <PinButton label={label} onClick={onClick} selected={selected}>
      <FeaturedArt size={size} tone={tone} />
    </PinButton>
  );
}

/** Cluster pin: accent disc with the count in tabular figures. */
export function ClusterPin({ size = 40, count, label, onClick, selected }: Common & { count: number }) {
  return (
    <PinButton label={label} onClick={onClick} selected={selected}>
      <ClusterArt size={size} count={count} />
    </PinButton>
  );
}

/** "You are here": cobalt dot in every mode, white rim, soft pulsing ring. */
export function HereDot({ size = 40, label }: Pick<Common, "size" | "label">) {
  return (
    <span className="hs-pin" role="img" aria-label={label}>
      <HereArt size={size} />
    </span>
  );
}

/** Gallery stage: the whole set, then the tones and the selected state. */
export function MapPins() {
  return (
    <div className="flex flex-col items-center gap-7">
      <PinStyles />
      <div className="flex flex-wrap items-end justify-center gap-7">
        {[
          { el: <ListingPin label="Listing" />, l: "Listing" },
          { el: <FeaturedPin label="Spotlight listing" />, l: "Spotlight" },
          { el: <ClusterPin count={12} label="12 listings here" />, l: "Cluster" },
          { el: <ClusterPin count={140} label="140 listings here" />, l: "Cluster 99+" },
          { el: <HereDot label="You are here" />, l: "You are here" },
        ].map(({ el, l }) => (
          <div key={l} className="flex flex-col items-center gap-2">
            {el}
            <span className="text-[11px] text-hs-muted">{l}</span>
          </div>
        ))}
      </div>
      <div className="flex flex-wrap items-end justify-center gap-7 rounded-[20px] bg-hs-ground-2 px-6 py-4">
        {[
          { el: <ListingPin label="Listing, charcoal" tone="charcoal" />, l: "Charcoal" },
          { el: <ListingPin label="Listing, white" tone="white" />, l: "White" },
          { el: <ListingPin label="Listing, selected" selected />, l: "Selected" },
          { el: <ListingPin label="Listing, not selected" selected={false} />, l: "Unselected" },
        ].map(({ el, l }) => (
          <div key={l} className="flex flex-col items-center gap-2">
            {el}
            <span className="text-[11px] text-hs-muted">{l}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
