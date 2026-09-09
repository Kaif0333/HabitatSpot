"use client";

import { useEffect, useRef } from "react";
import { useParams, useRouter } from "next/navigation";

import { LiquidGlassToggle } from "@/components/visuals/brand/LiquidGlassToggle";
import { href } from "@/lib/href";
import { isMode } from "@/lib/mode";

/**
 * The mode toggle, docked into the site's furniture.
 *
 * Plain English: the toggle itself — the liquid-glass pill with Stay, Buy and
 * Jobs on it — is an approved piece of the design system and is not redrawn
 * here. What this file adds is where it sits and what pressing it does:
 *
 *  · On a desktop screen it docks into the header bar, 44 pixels tall, in the
 *    middle, between the wordmark and the account controls.
 *  · On a phone it docks to the bottom of the screen, where a thumb is,
 *    floating over the page and clear of the rounded corner and the home bar
 *    at the bottom of modern phones (the "safe area").
 *  · Pressing a mode takes you to that mode's front page, so the mode is
 *    always in the web address as well as on the page. That is the rule the
 *    whole site is built on: the address is the truth, and the colours follow
 *    it.
 *
 * One deliberate choice about where the toggle takes you: always the chosen
 * mode's front page, never the matching page in the new mode. Stay, Buy and
 * Jobs have different searches, different filters and different cards, so
 * carrying a Stay search across into Buy would either lose half of it or show
 * something from the wrong mode. Going to the front page of the mode you
 * picked is the one behaviour that is the same everywhere and never surprises
 * anybody.
 */

/**
 * The name of the browser event `applyMode()` announces whenever the mode
 * really changes. It lives in `src/lib/clientStore.ts`; it is repeated here
 * because that module does not export the name, and this is the only other
 * place that listens for it.
 */
const MODE_EVENT = "hs:mode";

/**
 * Keeps the web address in step with the chosen mode.
 *
 * Mounted exactly once by the site shell — not by each toggle — because the
 * header toggle and the phone toggle are both on the page at all times, with
 * only one of them on show. Two copies of this would navigate twice.
 *
 * It listens for the mode change itself rather than watching a value, so that
 * only a real choice moves anybody: the page settling into its stored mode
 * when it first loads announces nothing, and a mode change that arrives
 * *because* the address already changed is recognised and ignored.
 */
export function ModeAddressSync() {
  const router = useRouter();
  const params = useParams<{ mode?: string }>();

  const modeInAddress = typeof params?.mode === "string" ? params.mode : null;

  // What the address currently says, kept in a box the listener can read
  // without being torn down and rebuilt on every navigation. It is written
  // after each navigation has settled, which is before the mode provider one
  // level up announces the matching mode change — so the listener below always
  // reads a current answer.
  const addressMode = useRef<string | null>(null);
  useEffect(() => {
    addressMode.current = modeInAddress;
  }, [modeInAddress]);

  useEffect(() => {
    function onModeChanged() {
      const chosen = document.documentElement.dataset.mode;
      if (!isMode(chosen)) return;
      // The address already says this. Nothing to do — this change came from
      // the address in the first place.
      if (addressMode.current === chosen) return;
      router.push(href(`/${chosen}`));
    }

    window.addEventListener(MODE_EVENT, onModeChanged);
    return () => window.removeEventListener(MODE_EVENT, onModeChanged);
  }, [router]);

  return null;
}

/**
 * The header version: the 44-pixel glass bar, shown from large screens up.
 * Below that width the bottom bar takes over, so this one is removed from the
 * page entirely rather than merely hidden — a screen reader should never meet
 * two copies of the same control.
 */
export function ModeToggleDocked() {
  return (
    <div className="hidden justify-center lg:flex">
      <LiquidGlassToggle size="docked" />
    </div>
  );
}

/**
 * The phone version: the same control, docked to the bottom of the screen.
 *
 * The strip around it catches no taps, so the page underneath stays fully
 * usable right up to the pill itself; only the pill is live. The padding at
 * the bottom is the phone's own safe area, so on a phone with a home bar the
 * toggle sits above it rather than under it.
 */
export function ModeDock() {
  return (
    <nav
      aria-label="Choose a mode"
      className="hs-z-toggle pointer-events-none fixed inset-x-0 bottom-0 pb-hs-safe-bottom lg:hidden"
      // The strip is furniture, not content: it holds the control and nothing
      // else. It is a named landmark so that on a phone every part of the page
      // belongs to one, which is what a screen reader uses to skip about.
      data-slot="mode-dock"
    >
      <div className="flex h-hs-bar-bottom items-end justify-center px-hs-gutter pb-3">
        <div className="pointer-events-auto">
          <LiquidGlassToggle size="docked" />
        </div>
      </div>
    </nav>
  );
}
