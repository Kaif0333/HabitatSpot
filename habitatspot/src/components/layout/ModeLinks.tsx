"use client";

import Link from "next/link";
import { SearchIcon } from "lucide-react";

import { useMode } from "@/components/mode/ModeProvider";
import { buttonVariants } from "@/components/ui/button";
import { modePath, modeRegistry } from "@/features/mode-registry";
import type { Mode } from "@/lib/mode";

import type { SitemapLink } from "./siteLinks";

/**
 * The parts of the header and the footer that belong to one mode.
 *
 * Plain English: most of the site's furniture says the same thing wherever you
 * are — the legal documents, the help centre, the Trust & Safety Centre. A few
 * pieces do not: "Post a stay" is not "Post a job", and the search you want on
 * a Buy page is the Buy search. Those pieces are gathered here, and every one
 * of them reads the current mode from the one place that knows it.
 *
 * The rule this file keeps: **only ever the current mode**. There is no list of
 * three anywhere below. Nothing belonging to Stay can appear on a Buy page,
 * because nothing here can even see the other two modes. (The one page that
 * belongs to no mode, the front door, asks the footer for a column of all
 * three instead — `Footer.tsx`, `modeColumn="all"` — and never for this one.)
 */

/** The mode's own actions in the header: search, and post something. */
export function HeaderModeActions() {
  const { mode } = useMode();
  const entry = modeRegistry(mode);

  return (
    <>
      <Link
        href={modePath.search(mode)}
        className="hs-tap hidden items-center gap-2 rounded-hs-control px-3 text-[15px] font-medium text-hs-ink-2 transition-[color,background-color] hs-dur-fast ease-hs-out hover:bg-hs-ground-2 hover:text-hs-ink focus-visible:hs-focus-ring sm:inline-flex"
      >
        <SearchIcon aria-hidden="true" className="size-[1.15em]" />
        Search {entry.itemNounPlural}
      </Link>

      {/* The phone version of the same link: the drawing shrinks, the finger
          target does not. */}
      <Link
        href={modePath.search(mode)}
        aria-label={`Search ${entry.itemNounPlural}`}
        className="hs-tap inline-flex items-center justify-center rounded-hs-control text-hs-ink-2 transition-[color,background-color] hs-dur-fast ease-hs-out hover:bg-hs-ground-2 hover:text-hs-ink focus-visible:hs-focus-ring sm:hidden"
      >
        <SearchIcon aria-hidden="true" className="size-5" />
      </Link>

      {/* The one coloured button in the bar. On a phone the wording shortens
          to "Post" so the row still fits at 320 pixels wide; what a screen
          reader hears stays the full sentence either way. */}
      <Link
        href={modePath.post(mode)}
        aria-label={entry.postLabel}
        className={buttonVariants({ size: "touch" })}
      >
        <span className="hidden sm:inline">{entry.postLabel}</span>
        <span className="sm:hidden">Post</span>
      </Link>
    </>
  );
}

/**
 * The footer column for whichever mode the visitor is in. Its heading is the
 * mode's own full name, so the column never has to say "this mode" — it says
 * "Stay & Rentals", and a visitor knows exactly where they are.
 */
export function FooterModeColumn() {
  const { mode } = useMode();
  const entry = modeRegistry(mode);

  const links = [
    { href: modePath.home(mode), label: `${entry.short} home` },
    { href: modePath.search(mode), label: `Search ${entry.itemNounPlural}` },
    { href: modePath.post(mode), label: entry.postLabel },
    { href: modePath.guides(mode), label: `${entry.short} guides` },
    { href: modePath.spotlight(mode), label: "Featured placements" },
  ];

  return (
    <nav aria-label={entry.label} className="flex flex-col gap-1 md:gap-3">
      <h2 className="hs-display text-[15px] font-semibold tracking-[-0.01em] text-hs-ink">{entry.label}</h2>
      {/* Each link is a 44-pixel tall target, and that height is the spacing,
          so the heading sits close above the first row. This column is built
          exactly like the two beside it in `Footer.tsx`, so the three line up
          whether they stand in a row or two abreast on a phone. */}
      <ul className="flex flex-col">
        {links.map((link) => (
          <li key={link.href}>
            <Link
              href={link.href}
              className="hs-tap inline-flex w-fit items-center rounded-hs-bar text-[14px] leading-snug text-hs-ink-2 transition-colors hs-dur-fast ease-hs-out hover:text-hs-accent-ink focus-visible:hs-focus-ring"
            >
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/**
 * The link to this mode's own machine-readable list of pages.
 *
 * Plain English: which file that is, and what the link says, is decided on the
 * server — see `SITEMAP_LINK_BY_MODE` in `siteLinks.ts`, which knows which
 * sitemaps are actually being served. All three answers are handed to this
 * component as plain text, and it picks the one for the mode the visitor is in.
 */
export function ModeSitemapLink({
  links,
  className,
}: {
  links: Record<Mode, SitemapLink>;
  className?: string;
}) {
  const { mode } = useMode();
  const link = links[mode];

  return (
    <a href={link.path} className={className}>
      {link.label}
    </a>
  );
}
