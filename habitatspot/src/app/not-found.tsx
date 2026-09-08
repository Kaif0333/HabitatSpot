import Link from "next/link";

import { SpotScene } from "@/components/visuals/spot/scenes/SpotScene";
import { MODES, MODE_REGISTRY } from "@/features/mode-registry";
import { href } from "@/lib/href";

/**
 * "That address does not exist" — the 404 screen.
 *
 * Plain English: this is what a visitor sees when they follow an old link, mis-
 * type an address, or land on something we have never had. It is also the last
 * stop for every refusal the site makes: `src/proxy.ts` quietly re-points
 * anything it does not recognise here, before a single byte is sent, so the
 * answer really does say "404" and not "everything is fine". A search engine
 * needs that; so does anything counting broken links.
 *
 * There is one button, and it is the honest one — back to the front door. Under
 * it, the three modes, because on a marketplace the most useful thing after a
 * dead end is a way straight back into looking.
 */
export default function NotFoundPage() {
  return (
    <main className="mx-auto flex w-full max-w-hs-content flex-1 items-center justify-center px-hs-gutter py-hs-section">
      <div className="flex w-full max-w-[560px] flex-col gap-9">
        {/* The scene's own headline is a level-two heading, because a scene is
            usually one part of a bigger page. Here it IS the page, so the page
            gets its own level-one heading for anyone using a screen reader. */}
        <h1 className="sr-only">Page not found</h1>

        <SpotScene
          variant="not-found"
          title="That address does not exist"
          body="The link may be old, or a letter may have gone astray. Nothing is broken — this page simply is not one of ours."
          action={{ label: "Back to the front door", href: href("/") }}
        />

        <nav aria-label="Start somewhere instead" className="border-t border-hs-line pt-6">
          <p className="text-center text-[13px] leading-snug text-hs-muted sm:text-start">
            Or pick up where you meant to be:
          </p>
          <ul className="mt-3 flex flex-wrap justify-center gap-2 sm:justify-start">
            {MODES.map((mode) => (
              <li key={mode}>
                <Link
                  href={href(`/${mode}`)}
                  className="hs-tap inline-flex items-center rounded-hs-pill border border-hs-line bg-hs-surface px-4 py-2 text-[14px] font-medium text-hs-ink transition-[transform,box-shadow,border-color,color] hs-dur-fast ease-hs-out hover:-translate-y-px hover:border-hs-accent hover:text-hs-accent-ink hover:shadow-hs-lift focus-visible:hs-focus-ring motion-reduce:hover:translate-y-0"
                >
                  {MODE_REGISTRY[mode].label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </main>
  );
}
