"use client";

import { useRef, type ReactNode } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { useMode } from "@/components/mode/ModeProvider";
import { CLAY_SHADOW_SMALL, ClayDefs, useClayIds } from "./ClayDefs";

gsap.registerPlugin(ScrollTrigger);

/**
 * Badge family: matte badges with one tiny glyph each. The accent is used on at
 * most one element, everything else is neutral tokens. Text is 12 px and stays
 * readable at that size.
 *
 * The round variants (owner / agent / operator / hired) are one object drawn on
 * a 256-unit grid: a thick rim disc, an inner face pressed into it with the
 * shared clay inner-shadow, and a soft top-right sheen — no gloss ellipse, no
 * sticker ring. The owner face carries the universal clay house masked into it,
 * so the badge and the icon set are literally the same house.
 *
 * Motion: on scroll into view the group settles from 0.85 with a small spring,
 * the owner badge breathes its shadow, and hovering a disc wobbles it 6° each
 * way about its own centre. All of it is skipped under reduced motion.
 */

export type BadgeKind = "owner" | "agent" | "operator" | "hired" | "featured" | "premium";
export type RoundKind = "owner" | "agent" | "operator" | "hired";

const LABEL: Record<BadgeKind, string> = {
  owner: "Direct Owner",
  // Global product: no market-specific register in the label. The exact wording
  // per market is still a founder call before launch.
  agent: "Registered agent",
  operator: "Operator",
  hired: "Hired here",
  featured: "Featured",
  premium: "Premium Owner",
};

const SUB: Partial<Record<BadgeKind, string>> = {
  owner: "owner-declared",
  featured: "Paid placement",
};

const HOUSE = "/assets/icons/shared-icon-house-512.webp";

/** 16-unit glyphs, stroke-based, currentColor — the small pill size only. */
function Glyph({ kind }: { kind: BadgeKind }) {
  const common = { fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round", strokeLinejoin: "round" } as const;
  switch (kind) {
    case "owner": // house in an open hand
      return (
        <g {...common}>
          <path d="M5.5 8.5 8 6.2l2.5 2.3V11h-5z" />
          <path d="M2.5 11.2c1.4 0 2-.4 3-.4h4c1 0 1.5.5 1.5 1.1 0 .6-.5 1-1.3 1H7.5" />
          <path d="M2.5 14c1.6 0 2.4.6 3.7.6h3.4c1.4 0 2.5-.6 4.4-2.6" />
        </g>
      );
    case "agent": // clipboard, three raised bars
      return (
        <g {...common}>
          <rect x="3.5" y="3" width="9" height="11" rx="2" />
          <path d="M6 2.5h4v1.6H6z" fill="currentColor" stroke="none" />
          <path d="M6 7.5h4M6 10h4M6 12.2h2.5" />
        </g>
      );
    case "operator": // keys
      return (
        <g {...common}>
          <circle cx="5.2" cy="5.2" r="2.7" />
          <path d="M7.2 7.2 13 13M11 11l1.6-1.6M9.6 9.6l1.4-1.4" />
        </g>
      );
    case "hired": // the plump check on its own — the one violet element
      return <path d="M3.6 8.5 6.7 11.6 12.4 5" {...common} strokeWidth={2.2} />;
    case "featured": // star
      return (
        <path
          d="M8 2.4l1.7 3.5 3.8.5-2.8 2.7.7 3.8L8 11.1l-3.4 1.8.7-3.8L2.5 6.4l3.8-.5z"
          fill="currentColor"
          stroke="currentColor"
          strokeWidth={1}
          strokeLinejoin="round"
        />
      );
    case "premium": // crown-less shield
      return (
        <g {...common}>
          <path d="M8 2.3 13 4.2v3.6c0 3-2.1 5-5 6.2-2.9-1.2-5-3.2-5-6.2V4.2z" />
          <path d="M8 5.6v4.2" />
        </g>
      );
  }
}

/** Which element carries the accent — never more than one. */
function tone(kind: BadgeKind): { glyph: string; bg: string; text: string; ring: string } {
  switch (kind) {
    case "owner":
      return { glyph: "var(--hs-accent)", bg: "var(--hs-surface)", text: "var(--hs-ink)", ring: "var(--hs-line)" };
    case "agent":
      return { glyph: "var(--hs-muted)", bg: "var(--hs-ground-2)", text: "var(--hs-ink-2)", ring: "transparent" };
    case "operator":
      return { glyph: "var(--hs-ink-2)", bg: "var(--hs-surface)", text: "var(--hs-ink)", ring: "var(--hs-line)" };
    case "hired":
      // the check is the only violet element, in the pill exactly as in the disc
      return { glyph: "var(--hs-accent-2)", bg: "var(--hs-surface)", text: "var(--hs-ink)", ring: "var(--hs-line)" };
    case "featured":
      return { glyph: "var(--hs-accent-2)", bg: "var(--hs-surface)", text: "var(--hs-ink)", ring: "var(--hs-line)" };
    case "premium":
      return { glyph: "var(--hs-accent)", bg: "var(--hs-accent-soft)", text: "var(--hs-ink)", ring: "transparent" };
  }
}

export function Badge({ kind, className = "" }: { kind: BadgeKind; className?: string }) {
  const t = tone(kind);
  const sub = SUB[kind];
  return (
    <span
      className={`inline-flex h-6 items-center gap-1.5 rounded-full pr-2.5 pl-1.5 align-middle text-[12px] leading-none font-medium whitespace-nowrap ${className}`}
      style={{ background: t.bg, color: t.text, boxShadow: `inset 0 0 0 1px ${t.ring}` }}
    >
      <svg viewBox="0 0 16 16" width={14} height={14} aria-hidden="true" style={{ color: t.glyph }}>
        <Glyph kind={kind} />
      </svg>
      <span>{LABEL[kind]}</span>
      {sub ? (
        <span className="text-[11px] font-normal" style={{ color: "var(--hs-muted)" }}>
          · {sub}
        </span>
      ) : null}
    </span>
  );
}

/* ---------------- round discs, 256-unit grid ---------------- */

const RIM_R = 120;
const FACE_R = 88;
const C = 128;
/** the house sits at 55% of the outer disc, centred */
const HOUSE_BOX = Math.round(RIM_R * 2 * 0.55);
const HOUSE_XY = C - HOUSE_BOX / 2;

/** Rim is the same colour a shade deeper, so the disc reads as one matte body. */
function deeper(face: string) {
  return `color-mix(in oklab, ${face} 82%, var(--hs-charcoal))`;
}

function discTone(kind: RoundKind): { rim: string; face: string; ink: string } {
  switch (kind) {
    case "agent":
      return { rim: deeper("var(--hs-ground-2)"), face: "var(--hs-ground-2)", ink: "var(--hs-ink-2)" };
    case "hired":
      // thick accent rim, cool-white face, violet check — set explicitly, never on-accent
      return { rim: "var(--hs-accent)", face: "var(--hs-ground)", ink: "var(--hs-accent-2)" };
    default:
      return { rim: deeper("var(--hs-accent)"), face: "var(--hs-accent)", ink: "var(--hs-on-accent)" };
  }
}

const DISC_STYLES = `
.hs-disc{display:inline-block;line-height:0;transition:transform var(--hs-dur-fast) var(--hs-ease-out)}
.hs-disc:hover{transform:translateY(-2px)}
@media (prefers-reduced-motion:reduce){.hs-disc{transition:none}.hs-disc:hover{transform:none}}
`;

/** Round disc variant: thick matte rim, pressed inner face, one glyph. */
export function RoundBadge({
  kind,
  size = 64,
  label,
}: {
  kind: RoundKind;
  size?: number;
  label?: string;
}) {
  const { reducedMotion } = useMode();
  const ids = useClayIds();
  const t = discTone(kind);
  const host = useRef<HTMLSpanElement>(null);
  const wobble = useRef<gsap.core.Timeline | null>(null);

  useGSAP(
    () => {
      const g = host.current?.querySelector<SVGGElement>("[data-hs-wobble]");
      if (!g || reducedMotion) return;
      wobble.current = gsap
        .timeline({ paused: true })
        .to(g, { rotation: -6, duration: 0.15, ease: "sine.inOut", svgOrigin: `${C} ${C}` })
        .to(g, { rotation: 6, duration: 0.3, ease: "sine.inOut", svgOrigin: `${C} ${C}` })
        .to(g, { rotation: 0, duration: 0.15, ease: "sine.inOut", svgOrigin: `${C} ${C}` });
      return () => {
        wobble.current?.kill();
        wobble.current = null;
      };
    },
    { scope: host, dependencies: [reducedMotion] },
  );

  return (
    <span
      ref={host}
      className="hs-disc"
      data-hs-badge={kind}
      onPointerEnter={() => wobble.current?.restart()}
      style={{ filter: CLAY_SHADOW_SMALL }}
    >
      <style href="hs-round-badge" precedence="default">
        {DISC_STYLES}
      </style>
      <svg
        viewBox="0 0 256 256"
        width={size}
        height={size}
        role={label ? "img" : undefined}
        aria-label={label}
        aria-hidden={label ? undefined : true}
      >
        <ClayDefs ids={ids} scale={0.5} />
        {kind === "owner" ? (
          <defs>
            <mask
              id={`${ids.shadow}-house`}
              maskUnits="userSpaceOnUse"
              x={HOUSE_XY}
              y={HOUSE_XY}
              width={HOUSE_BOX}
              height={HOUSE_BOX}
              style={{ maskType: "alpha" }}
            >
              <image
                href={HOUSE}
                x={HOUSE_XY}
                y={HOUSE_XY}
                width={HOUSE_BOX}
                height={HOUSE_BOX}
                preserveAspectRatio="xMidYMid meet"
              />
            </mask>
          </defs>
        ) : null}

        <g data-hs-wobble>
          <circle cx={C} cy={C} r={RIM_R} fill={t.rim} />
          <circle cx={C} cy={C} r={FACE_R} fill={t.face} filter={ids.url("inner")} />
          <circle cx={C} cy={C} r={FACE_R} fill={ids.url("sheen")} />

          {kind === "owner" ? (
            <rect
              x={HOUSE_XY}
              y={HOUSE_XY}
              width={HOUSE_BOX}
              height={HOUSE_BOX}
              fill="var(--hs-cream)"
              mask={`url(#${ids.shadow}-house)`}
            />
          ) : null}

          {kind === "hired" ? (
            <path
              d="M92 130l24 26 50-56"
              fill="none"
              stroke={t.ink}
              strokeWidth={24}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ) : null}

          {kind === "agent" || kind === "operator" ? (
            <g transform="translate(72 72) scale(7)" style={{ color: t.ink }}>
              <Glyph kind={kind} />
            </g>
          ) : null}
        </g>
      </svg>
    </span>
  );
}

/**
 * Wraps a row of discs: they settle in on scroll into view with a small spring
 * and a 0.08 s stagger, and the owner badge breathes its shadow. Static under
 * reduced motion, as the card requires.
 */
export function BadgeGroup({ children, className = "" }: { children: ReactNode; className?: string }) {
  const { reducedMotion } = useMode();
  const root = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const items = gsap.utils.toArray<HTMLElement>("[data-hs-badge]", root.current);
      if (!items.length) return;
      if (reducedMotion) {
        gsap.set(items, { opacity: 1, scale: 1 });
        return;
      }
      gsap.fromTo(
        items,
        { opacity: 0, scale: 0.85 },
        {
          opacity: 1,
          scale: 1,
          duration: 0.7,
          ease: "back.out(1.6)",
          stagger: 0.08,
          scrollTrigger: { trigger: root.current, start: "top 85%", once: true },
        },
      );
      const owner = root.current?.querySelector<HTMLElement>('[data-hs-badge="owner"]');
      if (owner) {
        // a breathing shadow, not a glow: the same two drop-shadows, softly deepened
        gsap.to(owner, {
          filter: "drop-shadow(0 1px 1px rgba(27,26,23,0.10)) drop-shadow(0 7px 16px rgba(27,26,23,0.18))",
          duration: 2.4,
          repeat: -1,
          yoyo: true,
          ease: "sine.inOut",
        });
      }
    },
    { scope: root, dependencies: [reducedMotion] },
  );

  return (
    <div ref={root} className={className}>
      {children}
    </div>
  );
}

const KINDS: BadgeKind[] = ["owner", "agent", "operator", "hired", "featured", "premium"];

function Row({ children, note }: { children: ReactNode; note: string }) {
  return (
    <div className="flex flex-col items-center gap-2">
      <div className="flex flex-wrap items-end justify-center gap-4">{children}</div>
      <span className="text-[11px] text-hs-muted">{note}</span>
    </div>
  );
}

/** Gallery stage: the pill family, then the discs at the sizes they ship at. */
export function Badges() {
  return (
    <div className="flex flex-col items-center gap-7">
      <Row note="Pill badges at 12 px text — one accent element each">
        {KINDS.map((k) => (
          <Badge key={k} kind={k} />
        ))}
      </Row>

      <BadgeGroup className="flex flex-col items-center gap-7">
        <Row note="Owner, agent and operator discs at 64, 128 and 256 px">
          {([64, 128, 256] as const).map((s) => (
            <div key={s} className="flex items-end gap-4">
              <RoundBadge kind="owner" size={s} label={`Direct owner badge, ${s} px`} />
              <RoundBadge kind="agent" size={s} label={`Registered agent badge, ${s} px`} />
              <RoundBadge kind="operator" size={s} label={`Operator badge, ${s} px`} />
            </div>
          ))}
        </Row>
        <Row note="‘Hired here’ disc at 48, 72 and 120 px — the check is the only violet">
          {([48, 72, 120] as const).map((s) => (
            <RoundBadge key={s} kind="hired" size={s} label={`Hired here badge, ${s} px`} />
          ))}
        </Row>
      </BadgeGroup>
    </div>
  );
}
