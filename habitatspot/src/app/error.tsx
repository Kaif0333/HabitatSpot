"use client";

import { useEffect } from "react";
import Link from "next/link";

import { SpotScene } from "@/components/visuals/spot/scenes/SpotScene";
import { href } from "@/lib/href";

/**
 * "Something went wrong at our end" — the screen for a page that threw.
 *
 * Plain English: when a page fails while it is being put together, the
 * framework swaps in this screen instead of the page. The rest of the site
 * around it keeps working, so this is a bad moment rather than a bad day.
 *
 * Three deliberate choices:
 *  - **One button, and it is "Try again".** Most of these are a moment's bad
 *    luck — a slow database, a dropped connection — so the useful action is to
 *    have another go, not to be sent somewhere else. `retry()` re-fetches and
 *    re-renders just the part that failed.
 *  - **We show the reference.** Every failure gets a short code, and the same
 *    code is in our own records. Quoting it turns "it broke" into something we
 *    can actually look up.
 *  - **We never show the fault itself.** The words a program uses when it fails
 *    can carry things a visitor should not see, so they stay in the records.
 */
export default function ErrorPage({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  useEffect(() => {
    // Into the browser's own log, where our monitoring picks it up. The full
    // fault, with its stack, is already written down on the server.
    console.error(error);
  }, [error]);

  return (
    <main className="mx-auto flex w-full max-w-hs-content flex-1 items-center justify-center px-hs-gutter py-hs-section">
      <div className="flex w-full max-w-[560px] flex-col gap-9">
        {/* The scene's own headline is a level-two heading, because a scene is
            usually one part of a bigger page. Here it IS the page, so the page
            gets its own level-one heading for anyone using a screen reader. */}
        <h1 className="sr-only">Something went wrong</h1>

        <SpotScene
          variant="not-found"
          title="Something went wrong at our end"
          body="That one is on us, not on you. Nothing you did has been lost — have another go, and it will usually come straight back."
          action={{ label: "Try again", onClick: retry }}
        />

        <div className="flex flex-col gap-3 border-t border-hs-line pt-6 text-center sm:text-start">
          {error.digest && (
            <p className="text-[13px] leading-snug text-hs-muted">
              Reference{" "}
              <span className="hs-tabular rounded-hs-bar bg-hs-ground-2 px-1.5 py-0.5 font-mono text-hs-ink-2">
                {error.digest}
              </span>{" "}
              — quote it and we can find this exact failure in our records.
            </p>
          )}
          <p className="text-[13px] leading-snug text-hs-muted">
            Still stuck?{" "}
            <Link
              href={href("/contact")}
              className="font-medium text-hs-accent-ink underline underline-offset-4 focus-visible:hs-focus-ring"
            >
              Tell us what happened
            </Link>{" "}
            and we will fix it.
          </p>
        </div>
      </div>
    </main>
  );
}
