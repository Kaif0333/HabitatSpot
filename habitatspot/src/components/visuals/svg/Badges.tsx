import type { ReactNode } from "react";

/**
 * Badge family: matte SVG-pill badges with one tiny glyph each. The accent is
 * used on at most one element (the glyph or the disc), everything else is
 * neutral tokens. Text is 12 px and stays readable at that size.
 * Round-disc variants (owner / agent / hired) serve the comparison section.
 */

export type BadgeKind = "owner" | "agent" | "operator" | "hired" | "featured" | "premium";

const LABEL: Record<BadgeKind, string> = {
  owner: "Direct Owner",
  agent: "RERA-registered agent",
  operator: "Operator",
  hired: "Hired here",
  featured: "Featured",
  premium: "Premium Owner",
};

const SUB: Partial<Record<BadgeKind, string>> = {
  owner: "owner-declared",
  featured: "Paid placement",
};

/**
 * 16-unit glyphs, stroke-based, currentColor. `tick` is the stroke drawn on
 * the hired disc (the disc itself is currentColor): on-accent when the disc
 * is the accent (pill), the accent when the disc is on-accent (RoundBadge).
 */
function Glyph({ kind, tick = "var(--hs-on-accent)" }: { kind: BadgeKind; tick?: string }) {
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
    case "hired": // check in a disc
      return (
        <g {...common}>
          <circle cx="8" cy="8" r="6" fill="currentColor" stroke="none" />
          <path d="M5.2 8.2 7.1 10 10.9 6.2" stroke={tick} strokeWidth={1.8} />
        </g>
      );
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
      return { glyph: "var(--hs-accent)", bg: "var(--hs-surface)", text: "var(--hs-ink)", ring: "var(--hs-line)" };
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

/** Round disc variant: thick rim, inner highlight, matte. Accent only on the owner/hired disc. */
export function RoundBadge({
  kind,
  size = 64,
  label,
}: {
  kind: "owner" | "agent" | "hired";
  size?: number;
  label?: string;
}) {
  const disc = kind === "agent" ? "var(--hs-ground-2)" : "var(--hs-accent)";
  const ink = kind === "agent" ? "var(--hs-ink-2)" : "var(--hs-on-accent)";
  return (
    <svg
      viewBox="0 0 64 64"
      width={size}
      height={size}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      style={{ filter: "drop-shadow(0 1px 1px rgba(27,26,23,0.10)) drop-shadow(0 6px 12px rgba(27,26,23,0.14))" }}
    >
      <circle cx={32} cy={32} r={30} fill={disc} />
      <circle cx={32} cy={32} r={25} fill="none" stroke="rgba(255,255,255,0.28)" strokeWidth={2} />
      <ellipse cx={30} cy={16} rx={14} ry={6} fill="#fff" opacity={0.18} />
      <g transform="translate(18 18) scale(1.75)" style={{ color: ink }}>
        <Glyph kind={kind} tick={disc} />
      </g>
    </svg>
  );
}

const KINDS: BadgeKind[] = ["owner", "agent", "operator", "hired", "featured", "premium"];

function Row({ children, note }: { children: ReactNode; note: string }) {
  return (
    <div className="flex flex-col items-center gap-2">
      <div className="flex flex-wrap items-center justify-center gap-2">{children}</div>
      <span className="text-[11px] text-hs-muted">{note}</span>
    </div>
  );
}

/** Gallery stage: the pill family on surface and on ground, plus the round discs. */
export function Badges() {
  return (
    <div className="flex flex-col items-center gap-6">
      <Row note="Pill badges at 12 px text — one accent element each">
        {KINDS.map((k) => (
          <Badge key={k} kind={k} />
        ))}
      </Row>
      <Row note="Round variants for the ‘Direct owner, no agent’ comparison">
        <RoundBadge kind="owner" label="Direct owner badge" />
        <RoundBadge kind="agent" label="Registered agent badge" />
        <RoundBadge kind="hired" label="Hired here badge" />
      </Row>
    </div>
  );
}
