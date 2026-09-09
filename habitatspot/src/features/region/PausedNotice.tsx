import Link from "next/link";

import { href } from "@/lib/href";

/**
 * The one short, honest notice a visitor gets when their country is switched
 * off at the moment.
 *
 * Plain English: it is a notice, not a wall. It says the country is closed,
 * says nothing is being taken from them, and leaves every control on the
 * screen working — including the country picker, which is the one thing that
 * might actually help.
 *
 * The way out is offered where there is not already one on screen. On the
 * region page itself the four pickers are directly underneath, so a link back
 * to the page somebody is already reading would be noise; anywhere else — the
 * top of a mode's home page, say — the link is the whole point of showing the
 * notice at all.
 */
export function PausedNotice({
  notice,
  /** Adds "Change your country", for anywhere the pickers are not on screen. */
  withWayOut = false,
}: {
  notice: { readonly title: string; readonly body: string };
  withWayOut?: boolean;
}) {
  return (
    <section
      aria-labelledby="region-paused"
      className="rounded-hs-card border border-hs-warning bg-hs-warning-soft p-5"
    >
      <h2
        id="region-paused"
        className="hs-display text-[18px] leading-tight font-semibold text-hs-warning-ink"
      >
        {notice.title}
      </h2>
      <p className="mt-2 max-w-hs-prose text-[14px] leading-[1.55] text-pretty text-hs-warning-ink">
        {notice.body}
      </p>

      {withWayOut ? (
        <Link
          href={href("/region")}
          className="hs-tap mt-3 inline-flex items-center rounded-hs-control text-[14px] font-medium text-hs-warning-ink underline underline-offset-4 transition-opacity hs-dur-fast ease-hs-out hover:opacity-80 focus-visible:hs-focus-ring motion-reduce:transition-none"
        >
          Change your country
        </Link>
      ) : null}
    </section>
  );
}
