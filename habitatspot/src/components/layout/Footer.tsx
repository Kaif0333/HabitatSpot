import { Suspense } from "react";
import Link from "next/link";

import { PrivacyChoicesLink } from "@/features/consent";
import { LEGAL_ENTITY, operatorLine } from "@/content/legal/entity";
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
 * The one thing that is *not* written here is the company's registered name
 * and number. Those are facts only the founder can supply; they live in
 * `src/content/legal/entity.ts` and the line simply does not appear until they
 * are filled in. Nothing here ever shows a stand-in.
 */
function LinkColumn({ title, links }: { title: string; links: readonly SiteLink[] }) {
  return (
    <nav aria-label={title} className="flex flex-col gap-4">
      <h2 className="hs-display text-[15px] font-semibold tracking-[-0.01em] text-hs-ink">{title}</h2>
      {/* No gap between the rows: each link is itself a 44-pixel tall
          target, which is the site's minimum for anything that can be
          pressed, and that height is the spacing. */}
      <ul className="flex flex-col">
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

export function Footer({ width }: { width: ShellWidth }) {
  const operator = operatorLine(LEGAL_ENTITY);

  return (
    <footer className="border-t border-hs-line bg-hs-ground-2">
      <div className={`mx-auto w-full px-hs-gutter ${SHELL_WIDTH_CLASS[width]}`}>
        {/* --- the map of the site ------------------------------------ */}
        <div className="grid gap-10 py-12 md:grid-cols-2 md:py-16 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div className="flex max-w-[36ch] flex-col gap-4">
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

          <FooterModeColumn />
          <LinkColumn title="HabitatSpot" links={COMPANY_LINKS} />
          <LinkColumn title="Trust and safety" links={TRUST_LINKS} />
        </div>

        {/* --- the strip the company is judged on --------------------- */}
        <div className="flex flex-col gap-6 border-t border-hs-line py-10">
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
