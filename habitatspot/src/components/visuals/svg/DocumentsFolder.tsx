"use client";

import { useId, useRef, useState } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { useMode } from "@/components/mode/ModeProvider";

/**
 * "Documents the owner declares": a layered ivory folder (back sheet, two
 * peeking sheet edges, front cover, three raised blank tabs, a raised bar and a
 * star medallion) tilted 10° in a real perspective box, so it reads as an
 * object on a desk rather than a flat icon.
 *
 * This visual is Buy-only, so its colours are locked and do NOT follow the
 * mode: the body is ivory in light and dark alike — a folder does not turn
 * charcoal when the lights go off — and the three tabs keep the Blueprint's
 * deep green, terracotta and stone.
 *
 * `declared` slides each confirmed tab out 6 px and brightens it; when all
 * three are declared the medallion pulses once. Reduced motion jumps to the
 * end state with no tween.
 */

/** Locked Buy palette for this object. Deep green has no token of its own. */
const TAB_1 = "#1F6F5F";
const TAB_2 = "var(--hs-buy-terracotta)"; // #C9683F
const TAB_3 = "#D9D4C7";
const MEDALLION = "#2A9D8F";
/** The body stays ivory in both themes; the back sheet is the same ivory, deepened. */
const BODY = "var(--hs-cream)";
const BODY_DEEP = "color-mix(in oklab, var(--hs-cream) 86%, var(--hs-charcoal))";
const BODY_MID = "color-mix(in oklab, var(--hs-cream) 94%, var(--hs-charcoal))";
const EDGE = "color-mix(in oklab, var(--hs-cream) 74%, var(--hs-charcoal))";

const MED = { cx: 150, cy: 146, r: 9 };

const FOLDER_STYLES = `
.hs-folder{display:inline-block;background:none;border:0;padding:0;margin:0;color:inherit}
.hs-folder--button{cursor:pointer;border-radius:24px}
.hs-folder--button:focus-visible{outline:2px solid var(--hs-accent-2);outline-offset:4px}
.hs-folder svg{filter:drop-shadow(0 2px 2px rgba(27,26,23,0.08)) drop-shadow(0 12px 22px rgba(27,26,23,0.16));display:block;width:100%;height:auto}
`;

/** An eight-point star as one path — the medallion relief. */
function star8(cx: number, cy: number, outer: number, inner: number) {
  const pts: string[] = [];
  for (let i = 0; i < 16; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = -Math.PI / 2 + (i * Math.PI) / 8;
    pts.push(`${(cx + r * Math.cos(a)).toFixed(2)} ${(cy + r * Math.sin(a)).toFixed(2)}`);
  }
  return `M${pts.join("L")}Z`;
}

export function DocumentsFolder({
  size = 240,
  label = "Documents the owner declares",
  onClick,
  declared = [false, false, false],
  className = "",
}: {
  /** the folder is 64% of its slot; `size` only caps it */
  size?: number;
  label?: string;
  onClick?: () => void;
  /** title deed, encumbrance certificate, tax receipts */
  declared?: [boolean, boolean, boolean];
  className?: string;
}) {
  const { reducedMotion } = useMode();
  const uid = useId().replace(/:/g, "");
  const host = useRef<HTMLDivElement>(null);
  const allDeclared = declared.every(Boolean);

  useGSAP(
    () => {
      const tabs = [1, 2, 3].map((i) => host.current?.querySelector<SVGGElement>(`[data-tab="${i}"]`));
      tabs.forEach((tab, i) => {
        if (!tab) return;
        const on = declared[i];
        const to = { y: on ? -6 : 0, filter: on ? "brightness(1.08)" : "brightness(1)" };
        if (reducedMotion) gsap.set(tab, to);
        else gsap.to(tab, { ...to, duration: 0.15, ease: "power2.out" });
      });

      const med = host.current?.querySelector<SVGGElement>("[data-medallion]");
      if (med && allDeclared && !reducedMotion) {
        gsap.fromTo(
          med,
          { scale: 1 },
          { scale: 1.12, duration: 0.22, yoyo: true, repeat: 1, ease: "sine.inOut", svgOrigin: `${MED.cx} ${MED.cy}` },
        );
      }
    },
    { scope: host, dependencies: [declared[0], declared[1], declared[2], reducedMotion] },
  );

  const art = (
    <div ref={host} style={{ perspective: "800px" }} className="w-full">
      <svg
        viewBox="0 0 200 200"
        aria-hidden="true"
        style={{ transform: "rotateY(10deg)", transformStyle: "preserve-3d" }}
      >
        <defs>
          <linearGradient id={`${uid}-top`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#fff" stopOpacity="0.55" />
            <stop offset="0.35" stopColor="#fff" stopOpacity="0.08" />
            <stop offset="1" stopColor="#000" stopOpacity="0.06" />
          </linearGradient>
          <linearGradient id={`${uid}-tab`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#fff" stopOpacity="0.45" />
            <stop offset="1" stopColor="#fff" stopOpacity="0" />
          </linearGradient>
          {/* the lower-left rim light the whole icon set shares */}
          <linearGradient id={`${uid}-rim`} x1="0" y1="1" x2="0.6" y2="0">
            <stop offset="0" stopColor="var(--hs-cream)" stopOpacity="0.35" />
            <stop offset="0.55" stopColor="var(--hs-cream)" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* back sheet */}
        <rect x={28} y={46} width={144} height={118} rx={16} fill={BODY_DEEP} />
        <rect x={28} y={46} width={144} height={118} rx={16} fill={`url(#${uid}-top)`} />
        <rect x={28} y={46} width={144} height={118} rx={16} fill={`url(#${uid}-rim)`} />

        {/* two peeking sheet edges */}
        <rect x={40} y={60} width={120} height={80} rx={10} fill={BODY} />
        <rect x={40} y={60} width={120} height={80} rx={10} fill="none" stroke={EDGE} strokeWidth={1} />
        <rect x={46} y={68} width={108} height={70} rx={10} fill={BODY_MID} />
        <rect x={46} y={68} width={108} height={70} rx={10} fill="none" stroke={EDGE} strokeWidth={1} />

        {/* three raised tabs (blank, no text) */}
        <g data-tab="3">
          <rect x={118} y={64} width={38} height={22} rx={8} fill={TAB_3} />
          <rect x={118} y={64} width={38} height={22} rx={8} fill={`url(#${uid}-tab)`} />
          <rect x={118} y={64} width={38} height={22} rx={8} fill={`url(#${uid}-rim)`} />
        </g>
        <g data-tab="2">
          <rect x={80} y={58} width={38} height={22} rx={8} fill={TAB_2} />
          <rect x={80} y={58} width={38} height={22} rx={8} fill={`url(#${uid}-tab)`} />
          <rect x={80} y={58} width={38} height={22} rx={8} fill={`url(#${uid}-rim)`} />
        </g>
        <g data-tab="1">
          <rect x={42} y={52} width={38} height={22} rx={8} fill={TAB_1} />
          <rect x={42} y={52} width={38} height={22} rx={8} fill={`url(#${uid}-tab)`} />
          <rect x={42} y={52} width={38} height={22} rx={8} fill={`url(#${uid}-rim)`} />
        </g>

        {/* front cover */}
        <path
          d="M28 92c0-8 6-14 14-14h116c8 0 14 6 14 14v56c0 8-6 16-16 16H44c-10 0-16-8-16-16Z"
          fill={BODY}
        />
        <path
          d="M28 92c0-8 6-14 14-14h116c8 0 14 6 14 14v56c0 8-6 16-16 16H44c-10 0-16-8-16-16Z"
          fill={`url(#${uid}-top)`}
        />
        <path
          d="M28 92c0-8 6-14 14-14h116c8 0 14 6 14 14v56c0 8-6 16-16 16H44c-10 0-16-8-16-16Z"
          fill={`url(#${uid}-rim)`}
        />
        <path
          d="M28 92c0-8 6-14 14-14h116c8 0 14 6 14 14v56c0 8-6 16-16 16H44c-10 0-16-8-16-16Z"
          fill="none"
          stroke={EDGE}
          strokeWidth={1}
        />

        {/* raised blank bar, top-left of the cover */}
        <rect x={44} y={96} width={54} height={8} rx={4} fill={BODY_DEEP} />
        <rect x={44} y={96} width={54} height={8} rx={4} fill={`url(#${uid}-tab)`} />

        {/* raised star medallion, lower-right — the deed seal, small */}
        <g data-medallion>
          <circle cx={MED.cx} cy={MED.cy} r={MED.r} fill={MEDALLION} />
          <path d={star8(MED.cx, MED.cy, MED.r * 0.5, MED.r * 0.22)} fill="var(--hs-cream)" fillOpacity={0.9} />
          <circle cx={MED.cx} cy={MED.cy} r={MED.r} fill={`url(#${uid}-rim)`} />
        </g>
      </svg>
    </div>
  );

  const box = { width: "64%", maxWidth: size };

  if (onClick) {
    return (
      <button
        type="button"
        className={`hs-folder hs-folder--button ${className}`}
        aria-label={label}
        onClick={onClick}
        style={box}
      >
        <style href="hs-documents-folder" precedence="default">{FOLDER_STYLES}</style>
        {art}
      </button>
    );
  }

  return (
    <figure className={`hs-folder ${className}`} role="img" aria-label={label} style={box}>
      <style href="hs-documents-folder" precedence="default">{FOLDER_STYLES}</style>
      {art}
    </figure>
  );
}

const DOCS = ["Title deed", "Encumbrance certificate", "Tax receipts"] as const;

/** Gallery stage: the folder with the three real document labels beside it. */
export function DocumentsFolderDemo() {
  const [declared, setDeclared] = useState<[boolean, boolean, boolean]>([false, false, false]);
  const toggle = (i: number) =>
    setDeclared((d) => d.map((v, j) => (i === j ? !v : v)) as [boolean, boolean, boolean]);

  return (
    <div className="flex w-full max-w-xl flex-col items-center gap-4 sm:flex-row sm:items-center sm:justify-center sm:gap-8">
      <div className="flex w-full max-w-[340px] justify-center">
        <DocumentsFolder declared={declared} />
      </div>
      <ul className="flex flex-col gap-2">
        {DOCS.map((d, i) => (
          <li key={d}>
            <button
              type="button"
              onClick={() => toggle(i)}
              aria-pressed={declared[i]}
              className="flex items-center gap-2 rounded-full border border-hs-line bg-hs-surface px-3 py-1.5 text-[12.5px] text-hs-ink transition-colors hover:bg-hs-ground-2"
            >
              <span
                aria-hidden="true"
                className="size-2.5 rounded-full"
                style={{ background: declared[i] ? MEDALLION : "var(--hs-line)" }}
              />
              {d}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
