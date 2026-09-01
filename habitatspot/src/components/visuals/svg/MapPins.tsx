import { PIN_HEAD, PIN_SOLID_PATH } from "./LogoMark";

/**
 * Map marker set on a 32 px grid. All markers reuse the logo silhouette.
 * Colour comes only from tokens; hover = 2 px lift + a deeper shadow.
 * The "you are here" ring pulses with CSS; reduced-motion leaves it static.
 */

const G = 32;
const S = G / PIN_HEAD.grid; // 24-grid → 32-grid
const SHADOW = "drop-shadow(0 1px 1px rgba(27,26,23,0.12)) drop-shadow(0 3px 6px rgba(27,26,23,0.18))";
const SHADOW_HOVER = "drop-shadow(0 2px 2px rgba(27,26,23,0.12)) drop-shadow(0 8px 14px rgba(27,26,23,0.22))";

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
.hs-pin:hover,.hs-pin:focus-visible{transform:translateY(-2px)}
.hs-pin:hover>svg,.hs-pin:focus-visible>svg{filter:${SHADOW_HOVER}}
.hs-pin:focus-visible{outline:2px solid var(--hs-accent-2);outline-offset:2px}
@keyframes hs-pin-pulse{0%{transform:scale(.55);opacity:.55}70%{transform:scale(1);opacity:0}100%{transform:scale(1);opacity:0}}
.hs-pin-ring{transform-origin:center;transform-box:fill-box;animation:hs-pin-pulse 2s var(--hs-ease-out) infinite}
@media (prefers-reduced-motion:reduce){.hs-pin-ring{animation:none;opacity:.22;transform:scale(.85)}
  .hs-pin,.hs-pin>svg{transition:none}}
`;

export function PinStyles() {
  return <style href="hs-map-pins" precedence="default">{PIN_STYLES}</style>;
}

type Common = { size?: number; label: string; onClick?: () => void };

/** Listing pin: mode accent with a white inner dot. */
export function ListingPin({ size = 40, label, onClick }: Common) {
  return (
    <button type="button" className="hs-pin" aria-label={label} onClick={onClick}>
      <svg viewBox={`0 0 ${G} ${G}`} width={size} height={size} aria-hidden="true">
        <g transform={`scale(${S})`}>
          <path d={PIN_SOLID_PATH} fill="var(--hs-accent)" />
          <circle cx={PIN_HEAD.cx} cy={PIN_HEAD.cy} r={3.2} fill="#fff" />
        </g>
      </svg>
    </button>
  );
}

/** Featured pin: accent-2 with a tiny star. */
export function FeaturedPin({ size = 40, label, onClick }: Common) {
  return (
    <button type="button" className="hs-pin" aria-label={label} onClick={onClick}>
      <svg viewBox={`0 0 ${G} ${G}`} width={size} height={size} aria-hidden="true">
        <g transform={`scale(${S})`}>
          <path d={PIN_SOLID_PATH} fill="var(--hs-accent-2)" />
          <path d={star(PIN_HEAD.cx, PIN_HEAD.cy + 0.3, 4.2, 1.9)} fill="#fff" strokeLinejoin="round" />
        </g>
      </svg>
    </button>
  );
}

/** Cluster pin: accent disc with the count in tabular figures. */
export function ClusterPin({ size = 40, count, label, onClick }: Common & { count: number }) {
  const text = count > 99 ? "99+" : String(count);
  return (
    <button type="button" className="hs-pin" aria-label={label} onClick={onClick}>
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
    </button>
  );
}

/** "You are here": accent dot, white rim, soft pulsing ring. */
export function HereDot({ size = 40, label }: Omit<Common, "onClick">) {
  return (
    <span className="hs-pin" role="img" aria-label={label}>
      <svg viewBox={`0 0 ${G} ${G}`} width={size} height={size} aria-hidden="true">
        <circle className="hs-pin-ring" cx={16} cy={16} r={14} fill="var(--hs-accent)" />
        <circle cx={16} cy={16} r={7} fill="#fff" />
        <circle cx={16} cy={16} r={5} fill="var(--hs-accent)" />
      </svg>
    </span>
  );
}

/** Gallery stage: the whole set. */
export function MapPins() {
  return (
    <div className="flex flex-wrap items-end justify-center gap-7">
      <PinStyles />
      {[
        { el: <ListingPin label="Listing" />, l: "Listing" },
        { el: <FeaturedPin label="Featured listing" />, l: "Featured" },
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
  );
}
