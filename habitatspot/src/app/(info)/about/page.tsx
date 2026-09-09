import type { Metadata } from "next";
import Link from "next/link";

import { SpotFlat } from "@/components/visuals/spot/SpotFlat";
import {
  ADVERTISING_MEDIUM_SENTENCE,
  BRAND_SENTENCE,
} from "@/components/layout/legalCopy";
import { COMPANY_DETAIL_FACT_IDS, entityFact, LEGAL_ENTITY } from "@/content/legal";
import { href } from "@/lib/href";
import { pageMetadata } from "@/server/seo";

/**
 * About HabitatSpot.
 *
 * Plain English, because a founder may read this:
 *
 *  · The two sentences that describe the company — the brand sentence and the
 *    advertising-medium sentence — are imported from
 *    `src/components/layout/legalCopy.ts` rather than retyped here. They are
 *    fixed wording; a second, slightly different version of either is exactly
 *    the thing a regulator would notice.
 *  · The company details are read from `src/content/legal/entity.ts`. Where a
 *    fact is not known yet — the registered name, the registration number, the
 *    registered address, the support email — the page prints that file's own
 *    honest sentence about why, and never a dash or a stand-in. Filling one in
 *    is one line in that file and this page follows.
 *  · The founder paragraph says only what is true and on the record: Kaif, in
 *    Hyderabad, building this alone. No team photographs, no head-count, no
 *    funding, no user numbers, no testimonials.
 */
export const metadata: Metadata = pageMetadata({
  title: "About HabitatSpot",
  description:
    "Who is behind HabitatSpot, why it charges no brokerage, what it sells instead, and the company details a reader, a partner or a regulator may need.",
  path: "/about",
});

/** The founder, named because a marketplace with nobody's name on it is worse. */
const FOUNDER = LEGAL_ENTITY.grievanceOfficer;

export default function Page() {
  return (
    <article className="flex flex-col gap-hs-section">
      {/* ── 1 · What this is ────────────────────────────────────────────── */}
      <header className="flex flex-col gap-10 md:flex-row md:items-center md:gap-16">
        <div className="flex flex-1 flex-col gap-5">
          <p className="text-xs leading-[1.3] font-medium tracking-[0.08em] text-hs-accent-ink uppercase">
            About
          </p>
          <h1 className="hs-display text-[30px] leading-[1.08] font-semibold tracking-[-0.015em] text-balance text-hs-ink md:text-[44px]">
            A marketplace with nobody standing in the middle
          </h1>
          {/* The brand sentence, word for word, from the one file that owns it. */}
          <p className="max-w-hs-prose text-lg leading-[1.5] text-hs-ink-2 md:text-xl">
            {BRAND_SENTENCE}
          </p>
        </div>
        {/* Spot, the site's own character, drawn flat so this page carries no
            3D and no extra scripting. Decoration for the sentence beside it,
            so it is hidden from a screen reader. */}
        <div aria-hidden="true" className="hidden md:block md:shrink-0">
          <SpotFlat expression="happy" size={168} />
        </div>
      </header>

      {/* ── 2 · Why there is no brokerage ───────────────────────────────── */}
      <section aria-labelledby="why" className="flex max-w-hs-prose flex-col gap-5">
        <h2
          id="why"
          className="hs-display text-[22px] leading-tight font-semibold text-hs-ink md:text-[28px]"
        >
          Why there is no brokerage
        </h2>
        <p className="text-base leading-[1.6] text-hs-ink-2 md:text-lg">
          Looking for a room, a plot or a job usually means going through somebody who is paid to
          stand between you and the person you actually need. That person controls what you are
          told, when you are told it, and how much the introduction costs — and the fee is charged
          for unlocking a door, not for doing the work of moving in or of hiring well.
        </p>
        <p className="text-base leading-[1.6] text-hs-ink-2 md:text-lg">
          HabitatSpot removes that step rather than repricing it. The person advertising is the
          person you write to. The conversation happens here, in writing, so both of you can read
          back what was agreed. Nothing is charged for an introduction, and no money passes between
          two people through this site — not a deposit, not a token amount, not a booking fee.
        </p>
        <p className="text-base leading-[1.6] text-hs-ink-2 md:text-lg">
          That has a cost, and it is worth being honest about it: because we take nothing from a
          deal, we also have no power over one. We do not hold your money, so we cannot return
          it, and we do not verify a title deed or an employer&rsquo;s books. Everything a badge
          claims on this site names the person who claimed it.{" "}
          <Link href={href("/trust")} className="text-hs-accent-ink underline underline-offset-4">
            The Trust &amp; Safety Centre sets out exactly what we check and what we do not
          </Link>
          .
        </p>
      </section>

      {/* ── 3 · What we sell instead ────────────────────────────────────── */}
      <section
        aria-labelledby="what-we-sell"
        className="rounded-hs-card bg-hs-ground-2 p-6 md:p-10 lg:p-12"
      >
        <div className="flex max-w-hs-prose flex-col gap-4">
          <h2
            id="what-we-sell"
            className="hs-display text-[22px] leading-tight font-semibold text-hs-ink md:text-[28px]"
          >
            What we sell instead
          </h2>
          {/* The advertising-medium sentence, word for word, from the same file
              the footer prints it from. */}
          <p className="text-base leading-[1.6] text-hs-ink md:text-lg">
            {ADVERTISING_MEDIUM_SENTENCE}
          </p>
          <p className="text-base leading-[1.6] text-hs-ink-2 md:text-lg">
            Two things are for sale, both of them to the side of the site that is advertising
            something: a Premium subscription, and a Spotlight slot that puts a listing in a
            labelled rail for a fixed number of days. Seekers, buyers and candidates pay nothing at
            all, and there is no plan under which they would.{" "}
            <Link
              href={href("/pricing")}
              className="text-hs-accent-ink underline underline-offset-4"
            >
              Every price is on the pricing page
            </Link>
            , with tax already inside it.
          </p>
        </div>
      </section>

      {/* ── 4 · Who is behind it ────────────────────────────────────────── */}
      <section aria-labelledby="founder" className="flex max-w-hs-prose flex-col gap-5">
        <h2
          id="founder"
          className="hs-display text-[22px] leading-tight font-semibold text-hs-ink md:text-[28px]"
        >
          Who is behind it
        </h2>
        <p className="text-base leading-[1.6] text-hs-ink-2 md:text-lg">
          HabitatSpot is built and run by {FOUNDER.name}, its founder, from Hyderabad in India. It
          is a one-person project at this stage, and there is no point pretending otherwise: there
          is no support floor, no sales team and no investor to answer to. What that buys you is
          that the person who writes the rules is the person who reads the complaints.
        </p>
        <p className="text-base leading-[1.6] text-hs-ink-2 md:text-lg">
          The site is open worldwide from the first day. The first listings, the first area pages
          and the first local writing start in Hyderabad, because that is the city the founder can
          check with his own eyes — a place page written about somewhere nobody here has walked is
          the sort of thing this site exists to avoid.
        </p>
        <p className="text-base leading-[1.6] text-hs-ink-2 md:text-lg">
          {FOUNDER.name} is also the named officer for grievances, so a complaint reaches a person
          rather than a queue.{" "}
          <Link
            href={href("/trust/grievance")}
            className="text-hs-accent-ink underline underline-offset-4"
          >
            The grievance desk names the role and prints the real clocks
          </Link>
          .
        </p>
      </section>

      {/* ── 5 · The company details ─────────────────────────────────────── */}
      <section aria-labelledby="details" className="flex flex-col gap-6">
        <div className="flex max-w-hs-prose flex-col gap-3">
          <h2
            id="details"
            className="hs-display text-[22px] leading-tight font-semibold text-hs-ink md:text-[28px]"
          >
            Company details
          </h2>
          <p className="text-base leading-[1.6] text-hs-ink-2 md:text-lg">
            What a partner, a payment company or a regulator would ask for. Where a line is not
            filled in, it says plainly why rather than showing a dash — the business is being
            registered, and each line appears here on the day it is issued.
          </p>
        </div>

        <dl className="flex flex-col">
          {COMPANY_DETAIL_FACT_IDS.map((id) => {
            const fact = entityFact(id);
            return (
              <div
                key={id}
                className="flex flex-col gap-1.5 border-t border-hs-line py-5 md:flex-row md:gap-8"
              >
                <dt className="text-[14px] leading-snug font-medium text-hs-ink md:w-64 md:shrink-0">
                  {fact.label}
                </dt>
                <dd
                  className={
                    fact.value
                      ? "text-[15px] leading-[1.6] text-hs-ink"
                      : "text-[15px] leading-[1.6] text-hs-muted"
                  }
                >
                  {fact.value ?? fact.whileMissing}
                </dd>
              </div>
            );
          })}
        </dl>

        <p className="max-w-hs-prose text-sm leading-[1.6] text-hs-muted">
          The same facts, with the version history attached, sit on{" "}
          <Link
            href={href("/legal/refunds")}
            className="text-hs-accent-ink underline underline-offset-4"
          >
            the refunds and cancellation page
          </Link>
          , which is the one the payment company reads.
        </p>
      </section>

      {/* ── 6 · Press ───────────────────────────────────────────────────── */}
      <section aria-labelledby="press" className="flex flex-col gap-6">
        <div className="flex max-w-hs-prose flex-col gap-3">
          <h2
            id="press"
            className="hs-display text-[22px] leading-tight font-semibold text-hs-ink md:text-[28px]"
          >
            Press
          </h2>
          <p className="text-base leading-[1.6] text-hs-ink-2 md:text-lg">
            Writing about us? The paragraph below is the one to quote, and the marks are here to
            save you cutting one out of a screenshot. Please do not recolour the wordmark or set it
            on a background it was not drawn for.
          </p>
        </div>

        <blockquote className="max-w-hs-prose border-s-2 border-hs-accent ps-6 text-base leading-[1.6] text-hs-ink md:text-lg">
          {BRAND_SENTENCE} It runs in three modes — Stay &amp; Rentals, Buy &amp; Sell Property, and
          Jobs — is free for anyone searching, and makes its money only from advertising options
          bought by owners and employers.
        </blockquote>

        <ul className="flex flex-wrap gap-3">
          {[
            { file: "/logo.svg", label: "Wordmark, scalable (SVG)" },
            { file: "/logo-charcoal.png", label: "Wordmark, dark on light (PNG)" },
            { file: "/logo-white.png", label: "Wordmark, light on dark (PNG)" },
          ].map((mark) => (
            <li key={mark.file}>
              <a
                href={mark.file}
                className="inline-flex h-hs-tap items-center rounded-hs-control border border-hs-line bg-hs-surface px-5 text-[15px] font-medium text-hs-ink transition-[border-color,color] hs-dur-fast ease-hs-out hover:border-hs-accent hover:text-hs-accent-ink focus-visible:hs-focus-ring motion-reduce:transition-none"
              >
                {mark.label}
              </a>
            </li>
          ))}
        </ul>

        <p className="max-w-hs-prose text-sm leading-[1.6] text-hs-muted">
          For anything else — a question, an interview, a correction to something already
          published —{" "}
          <Link
            href={href("/contact")}
            className="text-hs-accent-ink underline underline-offset-4"
          >
            write to us through the contact form
          </Link>
          . It opens a numbered ticket, so a press question does not sit unread in an inbox.
        </p>
      </section>
    </article>
  );
}
