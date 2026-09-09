"use client";

import { useEffect } from "react";
import Link from "next/link";

import { useMode } from "@/components/mode/ModeProvider";
import { SpotScene } from "@/components/visuals/spot/scenes/SpotScene";
import { href } from "@/lib/href";
import { MODES, MODE_META } from "@/lib/mode";

/**
 * When a Stay, Buy or Jobs page throws.
 *
 * Plain English: this file exists so that one broken page does not take the
 * mode with it. It sits *inside* the mode's own frame, which is a rule of the
 * framework and not a hope: an error screen replaces the page it was put in
 * front of and never the layout above it. So the frame, and the liquid-glass
 * mode toggle that docks into it (ticket HS-017), stay on screen and stay
 * usable — somebody can switch from a broken Stay page straight to Buy without
 * touching the address bar.
 *
 * Belt and braces: the three modes are also offered here as plain links, so the
 * way out never depends on the toggle above being reachable. `tests/dead-ends.spec.ts`
 * holds that rule.
 *
 * The drawing is the "lights have dropped" one rather than the "nothing here"
 * one, because nothing is missing: the page exists and could not be built this
 * time. That is what the sitemap asks for on this screen.
 */
export default function ModeError({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  // The mode still comes from the provider in the root layout, which is above
  // this boundary and therefore untouched by the failure.
  const { mode, setMode } = useMode();

  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex min-h-[60vh] w-full items-center justify-center py-hs-section">
      <div className="flex w-full max-w-[560px] flex-col gap-9">
        {/* The scene's own headline is a level-two heading, because a scene is
            usually one part of a bigger page. Here it IS the page, so the page
            gets its own level-one heading for anyone using a screen reader. */}
        <h1 className="sr-only">This page could not load</h1>

        <SpotScene
          variant="offline"
          title={`${MODE_META[mode].short} could not load that page`}
          body="The rest of HabitatSpot is fine — this one page tripped over. Have another go, or move to a different mode; both work from right here."
          action={{ label: "Try again", onClick: retry }}
        />

        <nav aria-label="Switch mode" className="border-t border-hs-line pt-6">
          <p className="text-center text-[13px] leading-snug text-hs-muted sm:text-start">
            Or carry on somewhere else:
          </p>
          <ul className="mt-3 flex flex-wrap justify-center gap-2 sm:justify-start">
            {MODES.map((other) => (
              <li key={other}>
                <Link
                  href={href(`/${other}`)}
                  onClick={() => setMode(other)}
                  aria-current={other === mode ? "page" : undefined}
                  className="hs-tap inline-flex items-center rounded-hs-pill border border-hs-line bg-hs-surface px-4 py-2 text-[14px] font-medium text-hs-ink transition-[transform,box-shadow,border-color,color] hs-dur-fast ease-hs-out hover:-translate-y-px hover:border-hs-accent hover:text-hs-accent-ink hover:shadow-hs-lift focus-visible:hs-focus-ring aria-[current=page]:border-hs-accent aria-[current=page]:text-hs-accent-ink motion-reduce:hover:translate-y-0"
                >
                  {MODE_META[other].label}
                </Link>
              </li>
            ))}
          </ul>
          {error.digest && (
            <p className="mt-4 text-center text-[13px] leading-snug text-hs-muted sm:text-start">
              Reference{" "}
              <span className="hs-tabular rounded-hs-bar bg-hs-ground-2 px-1.5 py-0.5 font-mono text-hs-ink-2">
                {error.digest}
              </span>
            </p>
          )}
        </nav>
      </div>
    </div>
  );
}
