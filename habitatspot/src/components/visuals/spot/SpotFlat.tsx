import { useId } from "react";
import type { SpotExpression } from "./SpotMascot";

/**
 * Flat Spot — the pre-hydration stand-in and the SVG twin of the 3D mascot.
 * Same silhouette, same six expressions, same window glow, drawn as plain SVG so
 * a scene has something correct to show on the very first paint.
 *
 * This file also owns SPOT_PROFILE: the one outline both twins are cut from.
 * SpotCanvas spins these numbers into a lathe, this file draws them as a path,
 * so the two can never drift apart.
 */

/* ---------- the silhouette ----------
   Head radius = 1, head centre at the origin, y pointing DOWN (SVG). Spot is a
   sphere flowing into a blunt rounded tip: the sphere is 60% of the total
   height (2 of 3.33), so the tip sits 2.33 below the head centre. The tip is a
   rounded cap, not a needle: it is a circular arc of half-width `tipX` that the
   sides meet tangentially at `tipSweep`. */
export const SPOT_PROFILE = {
  /** head radius; every other number is in these units */
  headR: 1,
  /** tip apex, measured down from the head centre (2 / 3.33 = sphere is 60% of the height) */
  tip: 2.33,
  /** half-width of the blunt tip cap */
  tipX: 0.16,
  /** how far the cap sweeps before the sides take over (64°) */
  tipSweep: (64 * Math.PI) / 180,
  /** how far the sides run straight out of the cap before curving to the head */
  nearTip: 0.55,
  /** how long the sides stay full below the equator before curving in */
  bulge: 0.62,
  /** half the visible height of the square box both twins render into */
  frameHalf: 2.4,
} as const;

/** Share of the square box the whole figure fills, top to bottom. */
export const SPOT_FIGURE_SHARE =
  (SPOT_PROFILE.headR + SPOT_PROFILE.tip) / (2 * SPOT_PROFILE.frameHalf);

/** How far the head centre sits above the box centre, so the silhouette is centred. */
export const SPOT_LIFT = (SPOT_PROFILE.tip - SPOT_PROFILE.headR) / 2;

/** Radius of the blunt tip cap. */
export const SPOT_TIP_R = SPOT_PROFILE.tipX / Math.sin(SPOT_PROFILE.tipSweep);

function r4(v: number) {
  return Number(v.toFixed(4));
}

/** The closed outline, drawn anticlockwise from the right of the tip. */
function buildOutline(): string {
  const { tip, tipX, tipSweep, nearTip, bulge } = SPOT_PROFILE;
  const capY = tip - SPOT_TIP_R * (1 - Math.cos(tipSweep));
  const tx = Math.cos(tipSweep);
  const ty = -Math.sin(tipSweep);
  const c1x = tipX + nearTip * tx;
  const c1y = capY + nearTip * ty;
  return [
    `M${r4(tipX)} ${r4(capY)}`,
    `C${r4(c1x)} ${r4(c1y)} 1 ${r4(bulge)} 1 0`,
    "A1 1 0 0 0 -1 0",
    `C-1 ${r4(bulge)} ${r4(-c1x)} ${r4(c1y)} ${r4(-tipX)} ${r4(capY)}`,
    `A${r4(SPOT_TIP_R)} ${r4(SPOT_TIP_R)} 0 0 0 ${r4(tipX)} ${r4(capY)}`,
    "Z",
  ].join(" ");
}

/** Spot's silhouette, head centre at (0,0), head radius 1, y down. */
export const SPOT_PATH = buildOutline();

/* ---------- face ---------- */
const EYE_DX = 0.3;
const EYE_Y = -0.16; // eyes sit a little above the head centre
const EYE_RX = 0.115; // bean: 1.0 wide
const EYE_RY = EYE_RX * 1.25; // bean: 1.25 tall
const EYE_ROLL = 8; // degrees, tops rolled inward
const WIN_Y = 0.29;
const WIN_R = 0.22;
const SMILE_W = 0.155; // half width of the happy ∩ dome
const SMILE_H = 0.115;
const TIP_Y = SPOT_PROFILE.tip;

/* thinking: three clay beads trail up and to the right of the head — the same
   positions the 3D twin uses, and no body shrink in either twin. */
const THINK_DOTS = [
  { cx: 0.7, cy: -0.98, r: 0.07 },
  { cx: 0.94, cy: -1.2, r: 0.105 },
  { cx: 1.22, cy: -1.46, r: 0.15 },
];

/* Head roll per expression, in SVG degrees (positive = clockwise on screen).
   The 3D twin rolls the other way round its +z axis, so these are its negatives. */
const TILT: Record<SpotExpression, number> = {
  neutral: 0,
  happy: 0,
  curious: -10,
  thinking: -6,
  sleepy: -5,
  oops: 15,
};

type Props = {
  expression?: SpotExpression;
  size?: number;
  /** overrides the window glow colour; defaults to the mode's second accent */
  windowTint?: string;
  className?: string;
};

/** One eye. `side` is -1 for the left eye, +1 for the right. */
function Eye(expression: SpotExpression, side: -1 | 1) {
  const x = side * EYE_DX;
  const roll = -side * EYE_ROLL; // tops lean inward
  const eye = "var(--hs-spot-eye)";

  if (expression === "happy") {
    // smiling eye: a thick half-ellipse ∩ stroke with round ends, a touch higher
    const y = EYE_Y - 0.01;
    return (
      <path
        d={`M ${r4(x - SMILE_W)} ${r4(y)} A ${SMILE_W} ${SMILE_H} 0 0 1 ${r4(x + SMILE_W)} ${r4(y)}`}
        fill="none"
        stroke={eye}
        strokeWidth={0.068}
        strokeLinecap="round"
      />
    );
  }
  if (expression === "sleepy") {
    // thin closed lines, resting a hair lower on the face
    return (
      <ellipse cx={x} cy={EYE_Y + 0.03} rx={EYE_RX} ry={0.042} fill={eye} />
    );
  }

  // every other state is the bean, at its own size and offset
  const scale =
    expression === "oops" ? 0.85 : expression === "curious" && side === 1 ? 1.25 : 1;
  const dx = expression === "thinking" ? 0.05 : 0;
  const dy = expression === "thinking" ? -0.06 : expression === "oops" ? -0.02 : 0;
  return (
    <ellipse
      cx={x + dx}
      cy={EYE_Y + dy}
      rx={r4(EYE_RX * scale)}
      ry={r4(EYE_RY * scale)}
      fill={eye}
      transform={`rotate(${roll} ${r4(x + dx)} ${r4(EYE_Y + dy)})`}
    />
  );
}

export function SpotFlat({
  expression = "neutral",
  size = 160,
  windowTint,
  className,
}: Props) {
  const uid = useId();
  const shadowId = `spot-shadow-${uid}`;
  const bodyId = `spot-body-${uid}`;
  const dotsId = `spot-dots-${uid}`;
  const thinking = expression === "thinking";
  const half = SPOT_PROFILE.frameHalf;
  const squash =
    expression === "oops" ? "scale(1.02 0.98)" : undefined; /* the 2% oops squash */
  const glow = windowTint ?? "var(--hs-accent-2)";

  return (
    <svg
      viewBox={`${-half} ${-half} ${half * 2} ${half * 2}`}
      width={size}
      height={size}
      className={className}
      aria-hidden="true"
      style={{ display: "block" }}
    >
      <defs>
        <radialGradient id={shadowId} cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="var(--hs-ink)" stopOpacity="0.24" />
          <stop offset="1" stopColor="var(--hs-ink)" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={bodyId} cx="38%" cy="24%" r="80%">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.55" />
          <stop offset="0.55" stopColor="#ffffff" stopOpacity="0" />
          <stop offset="1" stopColor="var(--hs-ink)" stopOpacity="0.12" />
        </radialGradient>
      </defs>
      {thinking && (
        <style>{`
          @keyframes ${dotsId} { from { transform: translateY(0) } to { transform: translateY(-0.05px) } }
          .${dotsId} { animation: ${dotsId} 1.6s ease-in-out infinite alternate; }
          @media (prefers-reduced-motion: reduce) { .${dotsId} { animation: none; } }
        `}</style>
      )}

      {/* the figure is lifted so its silhouette centres in the square box */}
      <g transform={`translate(0 ${-SPOT_LIFT})`}>
        <ellipse
          cx="0"
          cy={r4(TIP_Y + 0.06)}
          rx="0.62"
          ry="0.14"
          fill={`url(#${shadowId})`}
        />
        <g transform={`rotate(${TILT[expression]} 0 0) ${squash ?? ""}`}>
          <path d={SPOT_PATH} fill="var(--hs-cream)" />
          <path d={SPOT_PATH} fill={`url(#${bodyId})`} />
          {/* recessed window: a darker rim, then the steady glowing disc */}
          <circle
            cx="0"
            cy={WIN_Y}
            r={r4(WIN_R * 1.12)}
            fill="var(--hs-ink)"
            fillOpacity="0.12"
          />
          <circle cx="0" cy={WIN_Y} r={WIN_R} fill={glow} />
          <circle
            cx="0"
            cy={WIN_Y}
            r={r4(WIN_R * 0.8)}
            fill="#ffffff"
            fillOpacity="0.18"
          />
          {Eye(expression, -1)}
          {Eye(expression, 1)}
        </g>

        {thinking &&
          THINK_DOTS.map((d, i) => (
            <g
              key={i}
              className={dotsId}
              style={{ animationDelay: `${i * 0.25}s` }}
            >
              {/* a soft shadow under each clay bead, then the bead with a highlight */}
              <ellipse
                cx={d.cx}
                cy={r4(d.cy + d.r * 1.15)}
                rx={r4(d.r * 0.9)}
                ry={r4(d.r * 0.3)}
                fill="var(--hs-ink)"
                fillOpacity="0.12"
              />
              <circle cx={d.cx} cy={d.cy} r={d.r} fill="var(--hs-cream)" />
              <circle cx={d.cx} cy={d.cy} r={d.r} fill={`url(#${bodyId})`} />
              <circle
                cx={d.cx}
                cy={d.cy}
                r={d.r}
                fill="none"
                stroke="var(--hs-ink)"
                strokeOpacity="0.1"
                strokeWidth="0.014"
              />
            </g>
          ))}
      </g>
    </svg>
  );
}

export default SpotFlat;
