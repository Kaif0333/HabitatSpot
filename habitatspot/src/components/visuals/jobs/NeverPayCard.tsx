"use client";

import Image from "next/image";
import { motion } from "motion/react";
import { useMode } from "@/components/mode/ModeProvider";
import type { Mode } from "@/lib/mode";

/**
 * "Never pay to get a job" (Jobs) / "Never pay before visiting" (Stay, Buy).
 * One shared shield file for all modes. The tick is tinted in code: an accent-coloured
 * layer is masked by the shield's own alpha and blended with `lighten`, so only the
 * dark tick takes the accent while the pale shield body stays as drawn. No re-generated
 * image, no glass, no coin.
 */

const SHIELD = "/assets/icons/shared-safety-shield-512.webp";

type Copy = { title: string; body: string; action: string };

const COPY: Record<Mode, Copy> = {
  jobs: {
    title: "Never pay to get a job.",
    body: "Real employers never ask for a fee, a deposit or a training charge. If one does, that is your signal to walk away.",
    action: "Report a job that asks for money",
  },
  stay: {
    title: "Never pay before visiting.",
    body: "No token, no advance, no booking fee until you have seen the room and met the owner in person.",
    action: "Report a listing that asks for money",
  },
  buy: {
    title: "Never pay before visiting.",
    body: "Walk the plot and check the papers first. No owner on HabitatSpot should ask for money to arrange a visit.",
    action: "Report a listing that asks for money",
  },
};

const spring = { type: "spring", stiffness: 400, damping: 30 } as const;

export function NeverPayCard({
  mode: modeProp,
  className = "",
  onReport,
}: {
  demo?: boolean;
  mode?: Mode;
  className?: string;
  onReport?: () => void;
}) {
  const { mode: ctxMode, reducedMotion } = useMode();
  const mode = modeProp ?? ctxMode;
  const copy = COPY[mode];

  return (
    <div className={`flex w-full max-w-md items-center gap-6 ${className}`}>
      <div className="relative size-28 shrink-0 select-none sm:size-32" style={{ isolation: "isolate" }} aria-hidden="true">
        <Image
          src={SHIELD}
          alt=""
          width={128}
          height={128}
          draggable={false}
          className="size-full"
          style={{ filter: "drop-shadow(0 2px 2px rgba(27,26,23,0.10)) drop-shadow(0 10px 14px rgba(27,26,23,0.16))" }}
        />
        {/* Accent tint, masked to the shield, lighten-blended so only the dark tick recolours. */}
        <div
          className="absolute inset-0 bg-hs-accent"
          style={{
            mixBlendMode: "lighten",
            WebkitMaskImage: `url(${SHIELD})`,
            maskImage: `url(${SHIELD})`,
            WebkitMaskSize: "contain",
            maskSize: "contain",
            WebkitMaskRepeat: "no-repeat",
            maskRepeat: "no-repeat",
            WebkitMaskPosition: "center",
            maskPosition: "center",
          }}
        />
      </div>

      <div className="flex min-w-0 flex-col gap-2">
        <p className="hs-display text-xl font-semibold leading-tight text-hs-ink sm:text-2xl">{copy.title}</p>
        <p className="text-sm leading-relaxed text-hs-ink-2">{copy.body}</p>
        <motion.button
          type="button"
          onClick={onReport}
          whileTap={reducedMotion ? undefined : { scale: 0.98 }}
          transition={spring}
          className="group mt-1 inline-flex w-fit items-center gap-1.5 rounded-md text-sm font-medium text-hs-accent-ink underline decoration-transparent underline-offset-4 outline-none transition-[text-decoration-color] duration-[var(--hs-dur-fast)] hover:decoration-current focus-visible:ring-2 focus-visible:ring-hs-accent-2 focus-visible:ring-offset-2 focus-visible:ring-offset-hs-surface"
        >
          {copy.action}
          <span
            aria-hidden="true"
            className="inline-block transition-transform duration-[var(--hs-dur-fast)] ease-[var(--hs-ease-out)] group-hover:translate-x-0.5"
          >
            &rarr;
          </span>
        </motion.button>
      </div>
    </div>
  );
}

export default NeverPayCard;
