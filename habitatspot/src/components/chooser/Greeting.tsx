"use client";

import { SpotMascot } from "@/components/visuals/spot/SpotMascot";
import { Wordmark } from "@/components/visuals/svg/LogoMark";

import { GREETING } from "./copy";

/**
 * Spot says hello, and the site says what it is.
 *
 * Plain English: after the three pictures, one short block of words explaining
 * what this place actually is — because a picture cannot say "no brokerage" and
 * a stranger will not guess it.
 *
 * Spot is the clay mascot. He is drawn in 3D where the machine can manage it,
 * and where it cannot — an old browser, no graphics support, or somebody who
 * has asked for less movement — the same figure appears as a still picture.
 * Either way he is decoration: every word beside him is real text, and the page
 * reads perfectly with him missing entirely.
 */
export function Greeting({ className = "" }: { className?: string }) {
  return (
    <div className={`flex flex-col gap-6 ${className}`}>
      <div className="flex items-end gap-3">
        <SpotMascot expression="happy" size={112} follow className="-ms-3 shrink-0" />
        <div className="flex flex-col gap-2 pb-2">
          <Wordmark size={24} className="text-hs-ink" />
          <p className="text-xs leading-[1.3] font-medium tracking-[0.08em] text-hs-accent-ink uppercase">
            {GREETING.overline}
          </p>
        </div>
      </div>

      <div className="flex flex-col gap-4">
        <h1 className="hs-display max-w-[18ch] text-[34px] leading-[1.05] font-semibold text-hs-ink md:text-[46px]">
          {GREETING.heading}
        </h1>
        <p className="max-w-[52ch] text-[17px] leading-relaxed text-hs-ink-2 md:text-[19px]">
          {GREETING.lead}
        </p>
      </div>
    </div>
  );
}

export default Greeting;
