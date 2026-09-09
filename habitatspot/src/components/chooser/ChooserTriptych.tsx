"use client";

import { Wordmark } from "@/components/visuals/svg/LogoMark";
import { RootTriptych } from "@/components/visuals/three/RootTriptych";

/**
 * The first screen: three worlds, side by side.
 *
 * Plain English: warm, earth, electric. No headline over it — the picture does
 * the talking, and the words start underneath. Each panel is a real link with
 * its own name and one line of its own, so this is not a decorative header: it
 * is the choice itself, and a keyboard can walk it with the arrow keys.
 *
 * The panels are deliberately a little shorter than the screen, so the block of
 * words below shows at the bottom edge and nobody has to guess that the page
 * continues.
 *
 * The only thing laid over the pictures is the wordmark, so a stranger who has
 * followed a link here knows whose site this is before anything else. It sits
 * on a short wash of the brand charcoal so it stays readable whatever the film
 * underneath is doing, and it catches no taps.
 */
export function ChooserTriptych() {
  return (
    <div className="relative">
      <RootTriptych height="min(100dvh - 5rem, 880px)" stackedHeight="30vh" />

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-28"
        style={{
          background:
            "linear-gradient(to bottom, color-mix(in srgb, var(--hs-charcoal) 44%, transparent), transparent)",
        }}
      />
      <div className="pointer-events-none absolute inset-x-0 top-0 px-hs-gutter pt-6">
        <Wordmark size={24} style={{ color: "var(--hs-cream)" }} />
      </div>
    </div>
  );
}

export default ChooserTriptych;
