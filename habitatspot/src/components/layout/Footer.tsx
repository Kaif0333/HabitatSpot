import { Suspense } from "react";
import Link from "next/link";

import { PrivacyChoicesLink } from "@/features/consent";
import { LEGAL_ENTITY, operatorLine } from "@/content/legal/entity";
import { MODES, MODE_REGISTRY, modePath } from "@/features/mode-registry";
import { href } from "@/lib/href";
import { Wordmark } from "@/components/visuals/svg/LogoMark";

import { ADVERTISING_MEDIUM_SENTENCE, COMPUTER_GENERATED_VIDEO_SENTENCE } from "./legalCopy";
import { FooterModeColumn, ModeSitemapLink } from "./ModeLinks";
import { SHELL_WIDTH_CLASS, type ShellWidth } from "./shellWidth";
import {
  COMPANY_LINKS,
  LEGAL_LINKS,
  SITEMAP_LINK_BY_MODE,
  TRUST_LINKS,
  type SiteLink,
} from "./siteLinks";

/**
 * The footer — the quiet end of every public page.
 *
 * Plain English: this is where three different people look for three different
 * things, and all three have to find them without hunting.
 *
 *  · Somebody who could not find a page higher up looks for a map of the site.
 *  · Somebody who has had a bad experience looks for how to report it.
 *  · A regulator, a payment provider or a careful reader looks for what this
 *    company actually is, and what it says about itself in writing.
 *
 * So the footer carries, in order: the columns of links; then the strip that
 * every page is legally judged on — the sentence saying we sell advertising
 * space and nothing else, the six documents, the note that some of the films
 * on the site were made by a computer rather than a camera, and the privacy
 * link that visitors in the United States must be able to find.
 *
 * Its shape changes with the screen so that it never becomes the longest
 * thing on the page. On a phone the brand block sits on top, the first two
 * columns of links stand two abreast beneath it, and the third runs across
 * both with its links two abreast as well — so no column is ever left alone
 * beside a blank half; a tablet fits all three in one row; a laptop puts the
 * brand block beside them. Every link stays a 44-pixel target at every width
 * — the columns move, the targets do not.
 *
 * The first column belongs to the mode the visitor is in. On the one page
 * that belongs to no mode, the front door, it lists the three doors instead
 * (`modeColumn="all"`), so nothing on that page says "Stay" before a visitor
 * has said so.
 *
 * The one thing that is *not* written here is the company's registered name
 * and number. Those are facts only the founder can supply; they live in
 * `src/content/legal/entity.ts` and the line simply does not appear until they
 * are filled in. Nothing here ever shows a stand-in.
 */
function LinkColumn({
  title,
  links,
  className = "",
  listClassName = "flex flex-col",
}: {
  title: string;
  links: readonly SiteLink[];
  /** Where the column sits in the grid, when it is not simply the next cell. */
  className?: string;
  /** How the rows are laid out, when they are not simply one under another. */
  listClassName?: string;
}) {
  return (
    <nav aria-label={title} className={`flex flex-col gap-1 md:gap-3 ${className}`}>
      <h2 className="hs-display text-[15px] font-semibold tracking-[-0.01em] text-hs-ink">{title}</h2>
      {/* No gap between the rows: each link is itself a 44-pixel tall
          target, which is the site's minimum for anything that can be
          pressed, and that height is the spacing. The heading sits close
          above the first row for the same reason — the row already brings
          its own breathing room, so a wide gap on top of it reads as a hole.
          (The mode's own column in `ModeLinks.tsx` is built the same way.) */}
      <ul className={listClassName}>
        {links.map((link) => (
          <li key={link.href}>
            <Link
              href={link.href}
              className="hs-tap inline-flex w-fit items-center justify-start rounded-hs-bar text-[14px] leading-snug text-hs-ink-2 transition-colors hs-dur-fast ease-hs-out hover:text-hs-accent-ink focus-visible:hs-focus-ring"
            >
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** The small print at the very bottom: one link among several, same weight. */
const FINE_LINK =
  "hs-tap inline-flex items-center justify-start rounded-hs-bar underline underline-offset-4 transition-colors hs-dur-fast ease-hs-out hover:text-hs-accent-ink focus-visible:hs-focus-ring";

/** The three doors as a footer column, for the one page that belongs to no mode. */
const ALL_MODES_LINKS: readonly SiteLink[] = MODES.map((mode) => ({
  href: modePath.home(mode),
  label: MODE_REGISTRY[mode].label,
}));

export function Footer({
  width,
  modeColumn = "current",
}: {
  width: ShellWidth;
  /**
   * What the first column of links is: the current mode's own pages, or —
   * on the front door, where there is no current mode — the three modes.
   */
  modeColumn?: "current" | "all";
}) {
  const operator = operatorLine(LEGAL_ENTITY);

  return (
    <footer className="border-t border-hs-line bg-hs-ground-2">
      <div className={`mx-auto w-full px-hs-gutter ${SHELL_WIDTH_CLASS[width]}`}>
        {/* --- the map of the site ------------------------------------
            Phone: the brand block across the top, then the first two columns
            two abreast and the third across both (the narrowest phones, under
            400 pixels, keep one column). Tablet: all three columns in one row
            under the brand block. Laptop and up: the brand block beside the
            three. */}
        <div className="grid gap-x-6 gap-y-8 py-10 min-[400px]:grid-cols-2 md:grid-cols-3 md:py-16 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div className="flex max-w-[36ch] flex-col gap-4 min-[400px]:col-span-2 md:col-span-3 lg:col-span-1">
            <Wordmark size={24} className="text-hs-ink" />
            <p className="text-[15px] leading-relaxed text-hs-ink-2">
              One account for three things people actually search for: somewhere to live, land or a home to
              buy, and work. You talk to the owner or the employer yourself.
            </p>
            <Link
              href={href("/")}
              className="hs-tap inline-flex w-fit items-center justify-start rounded-hs-bar text-[14px] font-medium text-hs-accent-ink underline underline-offset-4 focus-visible:hs-focus-ring"
            >
              Choose a different mode
            </Link>
          </div>

          {modeColumn === "all" ? (
            <LinkColumn title="Modes" links={ALL_MODES_LINKS} />
          ) : (
            <FooterModeColumn />
          )}
          <LinkColumn title="HabitatSpot" links={COMPANY_LINKS} />
          {/* The third column would otherwise stand alone on a phone with a
              blank half beside it, so there it takes the whole width and its
              four rows stand two abreast; from the tablet width it is a
              column like the other two. */}
          <LinkColumn
            title="Trust and safety"
            links={TRUST_LINKS}
            className="min-[400px]:col-span-2 md:col-span-1"
            listClassName="grid gap-x-6 min-[400px]:grid-cols-2 md:flex md:flex-col"
          />
        </div>

        {/* --- the strip the company is judged on --------------------- */}
        <div className="flex flex-col gap-6 border-t border-hs-line py-8 md:py-10">
          <p className="max-w-hs-prose text-[14px] leading-relaxed text-hs-ink-2">
            {ADVERTISING_MEDIUM_SENTENCE}
          </p>

          <nav aria-label="Legal">
            <ul className="flex flex-wrap gap-x-5">
              {LEGAL_LINKS.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="hs-tap inline-flex items-center justify-start rounded-hs-bar text-[13px] leading-snug text-hs-ink-2 transition-colors hs-dur-fast ease-hs-out hover:text-hs-accent-ink focus-visible:hs-focus-ring"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div className="flex flex-col gap-2 text-[13px] leading-relaxed text-hs-muted">
            {operator ? <p>{operator}</p> : null}
            <p className="flex flex-wrap items-center gap-x-4 gap-y-2">
              <span>{COMPUTER_GENERATED_VIDEO_SENTENCE}</span>
              <ModeSitemapLink links={SITEMAP_LINK_BY_MODE} className={FINE_LINK} />
              <Link href={href("/region")} className={FINE_LINK}>
                Country, currency and units
              </Link>
              {/*
                "Your privacy choices" appears for visitors in the United
                States, where honouring the browser's own "do not sell or
                share" signal is not enough on its own — there has to be a link
                as well. It reads the request to know where somebody is, so it
                arrives a moment after the rest of the footer. It is the last
                thing on the last line, so nothing moves when it does.
              */}
              <Suspense fallback={null}>
                <PrivacyChoicesLink className={FINE_LINK} />
              </Suspense>
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
