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

type Props = {
  expression?: SpotExpression;
  size?: number;
  className?: string;
};

function eyeShape(expression: SpotExpression, x: number): React.ReactNode {
  switch (expression) {
    case "happy":
      // crescent: dark disc with a body-coloured disc cutting the lower half
      return (
        <>
          <circle cx={x} cy={EYE_Y} r={EYE_R} fill="var(--hs-charcoal)" />
          <circle cx={x} cy={EYE_Y + EYE_R * 0.9} r={EYE_R * 1.05} fill="var(--hs-cream)" />
        </>
      );
    case "sleepy":
      return <ellipse cx={x} cy={EYE_Y + EYE_R * 0.25} rx={EYE_R} ry={EYE_R * 0.42} fill="var(--hs-charcoal)" />;
    case "oops":
      return <circle cx={x} cy={EYE_Y} r={EYE_R * 1.25} fill="var(--hs-charcoal)" />;
    case "thinking":
      return <circle cx={x + EYE_R * 0.35} cy={EYE_Y - EYE_R * 0.4} r={EYE_R} fill="var(--hs-charcoal)" />;
    default:
      return <circle cx={x} cy={EYE_Y} r={EYE_R} fill="var(--hs-charcoal)" />;
  }
}

export function SpotFlat({ expression = "idle", size = 160, className }: Props) {
  const uid = useId();
  const shadowId = `spot-shadow-${uid}`;
  const bodyId = `spot-body-${uid}`;
  const tilt = expression === "oops" ? -9 : expression === "sleepy" ? 5 : expression === "thinking" ? -4 : 0;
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
      <ellipse cx={CX} cy={GRID + 0.4} rx={R * 0.55} ry={R * 0.11} fill={`url(#${shadowId})`} />
      <g transform={`rotate(${tilt} ${CX} ${CY})`}>
        <path d={PIN_SOLID_PATH} fill="var(--hs-cream)" />
        <path d={PIN_SOLID_PATH} fill={`url(#${bodyId})`} />
        {/* recessed window: a darker rim then the glowing disc */}
        <circle cx={CX} cy={WIN_Y} r={WIN_R * 1.12} fill="var(--hs-ink)" fillOpacity="0.12" />
        <circle cx={CX} cy={WIN_Y} r={WIN_R} fill="var(--hs-accent-2)" />
        <circle cx={CX} cy={WIN_Y} r={WIN_R * 0.8} fill="#ffffff" fillOpacity="0.18" />
        {eyeShape(expression, CX - EYE_DX)}
        {eyeShape(expression, CX + EYE_DX)}
      </g>
    </svg>
  );
}

export default SpotFlat;
