import { useId } from "react";
import { PIN_HEAD, PIN_SOLID_PATH } from "@/components/visuals/svg/LogoMark";
import type { SpotExpression } from "./SpotMascot";

/**
 * Flat Spot — the no-WebGL / server-render stand-in. Same pin silhouette as the
 * logo, two charcoal eyes, one accent-2 window disc and a soft contact shadow.
 * Pure SVG, so it is also what a scene shows for the first paint.
 */
const { cx: CX, cy: CY, r: R, grid: GRID } = PIN_HEAD;
const EYE_DX = R * 0.3;
const EYE_Y = CY - R * 0.16;
const EYE_R = R * 0.115;
const WIN_Y = CY + R * 0.29;
const WIN_R = R * 0.22;
const SMILE_W = R * 0.155; // half width of the happy ∩ dome
const SMILE_H = R * 0.115; // its height

/* thinking: the figure shrinks toward its tip so three thought dots fit above-right, inside the box */
const THINK_SHRINK = 0.86;
const THINK_DOTS = [
  { cx: CX + R * 0.62, cy: 5.3, r: R * 0.075 },
  { cx: CX + R * 0.8, cy: 3.55, r: R * 0.11 },
  { cx: CX + R * 1.02, cy: 1.65, r: R * 0.155 },
];

type Props = {
  expression?: SpotExpression;
  size?: number;
  className?: string;
};

function eyeShape(expression: SpotExpression, x: number): React.ReactNode {
  switch (expression) {
    case "happy": {
      // smiling eye: a thick half-ellipse ∩ stroke with round ends, a touch higher than the round eye
      const y = EYE_Y - R * 0.01;
      return (
        <path
          d={`M ${x - SMILE_W} ${y} A ${SMILE_W} ${SMILE_H} 0 0 1 ${x + SMILE_W} ${y}`}
          fill="none"
          stroke="var(--hs-charcoal)"
          strokeWidth={R * 0.068}
          strokeLinecap="round"
        />
      );
    }
    case "sleepy":
      return (
        <ellipse
          cx={x}
          cy={EYE_Y + EYE_R * 0.25}
          rx={EYE_R}
          ry={EYE_R * 0.42}
          fill="var(--hs-charcoal)"
        />
      );
    case "oops":
      return (
        <circle cx={x} cy={EYE_Y} r={EYE_R * 1.22} fill="var(--hs-charcoal)" />
      );
    case "thinking":
      return (
        <circle
          cx={x + EYE_R * 0.45}
          cy={EYE_Y - EYE_R * 0.5}
          r={EYE_R}
          fill="var(--hs-charcoal)"
        />
      );
    default:
      return <circle cx={x} cy={EYE_Y} r={EYE_R} fill="var(--hs-charcoal)" />;
  }
}

export function SpotFlat({
  expression = "idle",
  size = 160,
  className,
}: Props) {
  const uid = useId();
  const shadowId = `spot-shadow-${uid}`;
  const bodyId = `spot-body-${uid}`;
  const dotsId = `spot-dots-${uid}`;
  const thinking = expression === "thinking";
  // oops leans one way (8°), thinking the other (6°); the 3D twin uses the same angles
  const tilt =
    expression === "oops"
      ? 8
      : expression === "sleepy"
        ? -5
        : thinking
          ? -6
          : 0;
  const squash =
    expression === "oops"
      ? `translate(${CX} ${GRID}) scale(1.02 0.98) translate(${-CX} ${-GRID})`
      : "";
  const shrink = thinking
    ? `translate(${CX} ${GRID + 1}) scale(${THINK_SHRINK}) translate(${-CX} ${-(GRID + 1)})`
    : "";
  return (
    <svg
      viewBox={`0 0 ${GRID} ${GRID + 2}`}
      width={size}
      height={size}
      className={className}
      aria-hidden="true"
      style={{ display: "block", overflow: "visible" }}
    >
      <defs>
        <radialGradient id={shadowId} cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="var(--hs-ink)" stopOpacity="0.22" />
          <stop offset="1" stopColor="var(--hs-ink)" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={bodyId} cx="38%" cy="28%" r="80%">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.55" />
          <stop offset="0.55" stopColor="#ffffff" stopOpacity="0" />
          <stop offset="1" stopColor="var(--hs-ink)" stopOpacity="0.12" />
        </radialGradient>
      </defs>
      {thinking && (
        <style>{`
          @keyframes ${dotsId} { from { transform: translateY(0) } to { transform: translateY(-0.35px) } }
          .${dotsId} { animation: ${dotsId} 1.6s ease-in-out infinite alternate; }
          @media (prefers-reduced-motion: reduce) { .${dotsId} { animation: none; } }
        `}</style>
      )}
      <g transform={`${shrink} ${squash}`}>
        <ellipse
          cx={CX}
          cy={GRID + 0.4}
          rx={R * 0.55}
          ry={R * 0.11}
          fill={`url(#${shadowId})`}
        />
        <g transform={`rotate(${tilt} ${CX} ${CY})`}>
          <path d={PIN_SOLID_PATH} fill="var(--hs-cream)" />
          <path d={PIN_SOLID_PATH} fill={`url(#${bodyId})`} />
          {/* recessed window: a darker rim then the glowing disc */}
          <circle
            cx={CX}
            cy={WIN_Y}
            r={WIN_R * 1.12}
            fill="var(--hs-ink)"
            fillOpacity="0.12"
          />
          <circle cx={CX} cy={WIN_Y} r={WIN_R} fill="var(--hs-accent-2)" />
          <circle
            cx={CX}
            cy={WIN_Y}
            r={WIN_R * 0.8}
            fill="#ffffff"
            fillOpacity="0.18"
          />
          {eyeShape(expression, CX - EYE_DX)}
          {eyeShape(expression, CX + EYE_DX)}
        </g>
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
              cy={d.cy + d.r * 1.15}
              rx={d.r * 0.9}
              ry={d.r * 0.3}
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
              strokeWidth="0.12"
            />
          </g>
        ))}
    </svg>
  );
}

export default SpotFlat;
