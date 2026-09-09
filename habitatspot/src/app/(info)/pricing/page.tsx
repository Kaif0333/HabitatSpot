import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";

import { Button } from "@/components/ui/button";
import { PricingHeroCard } from "@/components/visuals/brand/PricingHeroCard";
import { FeaturedArt } from "@/components/visuals/svg/MapPins";
import { entityFact } from "@/content/legal";
import { MODES, MODE_REGISTRY } from "@/features/mode-registry";
import { href } from "@/lib/href";
import { DEFAULT_LOCALE } from "@/lib/locale";
import type { Mode } from "@/lib/mode";
import { formatMoney, splitTaxInclusive } from "@/lib/money";
import { pageMetadata } from "@/server/seo";
import {
  cheapestLine,
  getPriceBook,
  isPriceRange,
  priceCeilingOf,
  priceOf,
  taxRateInWords,
  type PremiumPlanId,
  type PriceBook,
  type PriceLine,
  type SpotlightCycle,
} from "@/server/pricing";

import { ReaderPriceNote, ReaderPriceNoteSkeleton } from "./_reader-price";

/**
 * Pricing.
 *
 * Plain English, because a founder may read this:
 *
 *  · Not one price is typed into this file. Every figure comes from
 *    `src/server/pricing`, which reads the settings table and falls back to the
 *    prices written in the product specification. Changing a price is therefore
 *    one change in one place, and this page cannot drift away from what the
 *    card is actually charged.
 *  · The page is built once and served from the cache. The only piece that
 *    knows who is reading is the one line about the reader's own currency,
 *    which arrives a moment later inside its own boundary. That is why the
 *    rupee price is readable with scripting switched off: it is in the page the
 *    server sent, not something a script fills in.
 *  · The things a pricing page is normally guilty of are absent on purpose:
 *    there is no "most chosen" ribbon, no crossed-out price that was never
 *    charged, and no clock counting down. Every section either states a price
 *    or states a promise, and "cancel any time" sits beside the button that
 *    starts a subscription rather than in the small print at the bottom.
 */

export const metadata: Metadata = pageMetadata({
  title: "Pricing: free for seekers, paid only for owners",
  description:
    "Searching, messaging and applying on HabitatSpot are free and always will be. Owners and employers pay for two things only: Premium, and a Spotlight slot. Prices include tax.",
  path: "/pricing",
});

/* ---------------------------------------------------------------------------
   Writing a price for a reader
   ------------------------------------------------------------------------ */

/**
 * A price, in Indian rupees, for an English reader.
 *
 * The page is cached and shared by everybody, so the figure is formatted for
 * one fixed reading style rather than for the visitor. The visitor's own
 * currency appears separately, in the one line that knows who they are.
 */
function writePrice(book: PriceBook, line: PriceLine): string {
  return formatMoney(priceOf(book, line), { locale: DEFAULT_LOCALE });
}

/** A price that varies by city, written honestly as both ends of its range. */
function writePriceRange(book: PriceBook, line: PriceLine): string {
  const ceiling = priceCeilingOf(book, line);
  if (!isPriceRange(line) || ceiling === null) return writePrice(book, line);
  return `${writePrice(book, line)} to ${formatMoney(ceiling, { locale: DEFAULT_LOCALE })}`;
}

/** "a week" or "four weeks", in the words a sentence needs. */
const CYCLE_WORDS: Record<SpotlightCycle, { each: string; per: string }> = {
  week: { each: "a week", per: "per week" },
  "four-weeks": { each: "four weeks", per: "per four-week cycle" },
};

/** How each subscription length is named on screen. */
const TERM_WORDS = {
  month: "a month",
  quarter: "three months",
  year: "a year",
} as const;

/* ---------------------------------------------------------------------------
   The words
   ------------------------------------------------------------------------ */

/** What free covers for anybody at all (product spec §5.1). */
const FREE_FOR_EVERYONE = [
  "Search all three modes with every filter, and use the map.",
  "Read every listing and every job in full, including the whole description.",
  "Save what you like, and be told when something new matches a saved search.",
  "Start a conversation and carry on replying for as long as it takes.",
  "Post a listing or a job, edit it, and keep its availability honest.",
  "Draw a plot outline, keep your dashboard, report anything, appeal anything.",
];

/** What free covers on the side of the site that can pay (product spec §5.1). */
const FREE_FOR_OWNERS = [
  "Up to five listings live at once, and fifteen photos on each of them.",
  "Unlimited chat. A free owner is never stopped from replying, only from revealing the hidden digits of a phone number.",
  "Every enquiry and every application reaches you, at no cost, in the order it arrived.",
];

/** What Premium adds, and what it deliberately does not (product spec §5.1, §5.2). */
const PREMIUM_ROWS = [
  {
    what: "Revealing a phone number in chat",
    free: "Read and reply to everything. The digits stay hidden.",
    premium: "Unlimited.",
  },
  {
    what: "Being told about a lead or an applicant",
    free: "With the rest of your notices.",
    premium: "Straight away.",
  },
  {
    what: "Where you sit in the results",
    free: "Ranked by how well you match and how near you are, like everybody else.",
    premium:
      "The same ranking, with a tie-break inside a distance band. It never buys a position; only a Spotlight slot does that.",
  },
  {
    what: "The Premium Owner and Premium Employer label",
    free: "Not included.",
    premium: "Shown on your listings. It is a receipt, not a recommendation.",
  },
  {
    what: "Who looked, and what they did",
    free: "Not included.",
    premium: "Included.",
  },
  {
    what: "How many listings and photos you may have",
    free: "Five listings, fifteen photos each.",
    premium: "Raised.",
  },
] as const;

/** The three subscriptions, and who each one is for. */
const PREMIUM_PLANS: readonly { id: PremiumPlanId; name: string; who: string }[] = [
  {
    id: "owner",
    name: "Premium Owner",
    who: "One owner with a room, a flat or a plot to let or to sell.",
  },
  {
    id: "multi",
    name: "Premium Multi",
    who: "A paying-guest house, a hostel or anyone running many listings at once.",
  },
  {
    id: "employer",
    name: "Premium Employer",
    who: "A shop, a kitchen or a small business hiring. The price follows the city.",
  },
];

/**
 * Why each mode's Spotlight cycle is the length it is.
 *
 * This is the honest half of the section: a cycle length is a commercial
 * decision, and saying out loud why it was chosen is what stops it reading as
 * an arbitrary way of charging more.
 */
const CYCLE_REASON: Record<Mode, string> = {
  stay:
    "A room is usually taken within days of the first visit. A longer slot would go on charging for a room that has already gone.",
  buy:
    "A plot or a flat takes weeks of visits, papers and second opinions. A week would be over before the first serious buyer had walked it.",
  jobs:
    "Hiring moves fast, and a shift job is often filled within days of the advert going up. A week matches how long the advert is genuinely useful.",
};

/** What we never do with money (product spec §4.1, §5.4, §5.6). */
const NEVER = [
  "We never take a commission. Not on a rent, not on a sale, not on a salary.",
  "No money passes between two people through this site. There is no escrow, no wallet and no holding account.",
  "Posting is free in all three modes. There is no listing fee and there never will be.",
  "No crossed-out price that was never charged, no clock counting down, and no “one left” unless one is genuinely left.",
  "Cancel in two taps. Premium runs to the end of the period you have paid for and then stops.",
  "Anything you unlocked while you were paying stays visible for good, including after you cancel.",
];

/* ---------------------------------------------------------------------------
   The page
   ------------------------------------------------------------------------ */

export default async function Page() {
  const book = await getPriceBook();

  const ownerMonthly = book.premium.owner.terms.find((term) => term.cycle === "month");
  if (!ownerMonthly) {
    throw new Error(
      "The price list has no monthly Premium Owner price. Check src/server/pricing/defaults.ts.",
    );
  }

  // The cheapest weekly slot anywhere on the site — the honest "from" figure
  // for the opening paragraph. Buy is left out of it because a four-week cycle
  // is not a week and putting the two side by side would flatter the number.
  const weeklySlots = MODES.flatMap((mode) =>
    book.spotlight[mode].cycle === "week" ? book.spotlight[mode].slots : [],
  );
  const cheapestWeekly = cheapestLine(weeklySlots);

  const tax = splitTaxInclusive(priceOf(book, ownerMonthly.price), book.taxBasisPoints);
  const gstFact = entityFact("gstNumber");
  // Whether the company has a tax registration yet decides how the tax section
  // is worded. Registering does not change a single price on this page, because
  // every price here already has the tax inside it.
  const registeredForTax = gstFact.value !== null;

  return (
    <article className="flex flex-col gap-hs-section">
      {/* ── 1 · The answer, in the first sentence ───────────────────────── */}
      <header className="flex flex-col gap-10 md:flex-row md:items-center md:gap-16">
        <div className="flex flex-1 flex-col gap-5">
          <p className="text-xs font-medium uppercase tracking-[0.08em] text-hs-accent-ink">
            Pricing
          </p>
          {/* The largest type on the page, and the first thing on it, because it
              is the one fact most people came here to check. */}
          <h1 className="hs-display text-[30px] font-semibold leading-[1.08] tracking-[-0.015em] text-balance md:text-[44px]">
            Seekers and candidates never pay
          </h1>
          <p className="max-w-hs-prose text-lg leading-[1.5] text-hs-ink-2 md:text-xl">
            Searching, messaging, visiting and applying cost nothing, and they always will. The only
            money we take is from owners and employers who choose to pay to be seen: Premium from{" "}
            <span className="font-mono tabular-nums text-hs-ink">
              {writePrice(book, ownerMonthly.price)}
            </span>{" "}
            a month
            {cheapestWeekly ? (
              <>
                , or a Spotlight slot from{" "}
                <span className="font-mono tabular-nums text-hs-ink">
                  {writePrice(book, cheapestWeekly)}
                </span>{" "}
                for a week
              </>
            ) : null}
            . Tax is already inside{" "}
            {cheapestWeekly ? "both figures" : "that figure"}. Nothing else here has a price.
          </p>
        </div>
        {/* The clay card object. It is decoration for the sentence beside it, so
            it is hidden from a screen reader and never carries information. */}
        <div className="hidden md:block md:shrink-0">
          <PricingHeroCard width={240} />
        </div>
      </header>

      {/* ── 2 · What free actually gives you ────────────────────────────── */}
      <section aria-labelledby="free" className="flex flex-col gap-8">
        <div className="flex items-start gap-5 md:gap-8">
          <Image
            src="/assets/icons/jobs-icon-no-fee-coin-512.webp"
            alt=""
            width={128}
            height={128}
            quality={72}
            className="hidden size-20 shrink-0 md:block"
          />
          <div className="flex max-w-hs-prose flex-col gap-4">
            <h2
              id="free"
              className="hs-display text-[22px] font-semibold leading-tight md:text-[28px]"
            >
              Free is the whole marketplace
            </h2>
            <p className="text-lg leading-[1.5] text-hs-ink-2 md:text-xl">
              Free is not a trial, and nothing on it expires. Everything below is what an account gets
              without paying us anything, on the day it is opened and on the day after that.
            </p>
          </div>
        </div>

        <div className="grid gap-10 md:grid-cols-2 md:gap-12">
          <div className="flex flex-col gap-4 border-t border-hs-line pt-6">
            <h3 className="hs-display text-[17px] font-semibold leading-tight md:text-[18px]">
              For everybody, for good
            </h3>
            <ul className="flex flex-col gap-3">
              {FREE_FOR_EVERYONE.map((line) => (
                <li key={line} className="flex gap-3 text-base leading-relaxed">
                  <span
                    aria-hidden="true"
                    className="mt-2 size-1.5 shrink-0 rounded-hs-pill bg-hs-accent"
                  />
                  <span>{line}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="flex flex-col gap-4 border-t border-hs-line pt-6">
            <h3 className="hs-display text-[17px] font-semibold leading-tight md:text-[18px]">
              For owners and employers too
            </h3>
            <ul className="flex flex-col gap-3">
              {FREE_FOR_OWNERS.map((line) => (
                <li key={line} className="flex gap-3 text-base leading-relaxed">
                  <span
                    aria-hidden="true"
                    className="mt-2 size-1.5 shrink-0 rounded-hs-pill bg-hs-accent"
                  />
                  <span>{line}</span>
                </li>
              ))}
            </ul>
            <p className="text-sm leading-relaxed text-hs-muted">
              How many listings a new account may keep live rises as the account settles in, which is
              the same rule that keeps a hundred fake adverts from appearing in one afternoon.
            </p>
          </div>
        </div>
      </section>

      {/* ── 3 · Free against Premium ────────────────────────────────────── */}
      <section aria-labelledby="premium" className="flex flex-col gap-8">
        <div className="flex max-w-hs-prose flex-col gap-4">
          <h2
            id="premium"
            className="hs-display text-[22px] font-semibold leading-tight md:text-[28px]"
          >
            What Premium adds
          </h2>
          <p className="text-lg leading-[1.5] text-hs-ink-2 md:text-xl">
            Premium is for the side of the site that is advertising something. It is a monthly
            subscription, it does not change what your listing says, and it cannot put you at the top
            of a page.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[36rem] border-collapse text-start text-sm">
            <thead>
              <tr className="border-b border-hs-line">
                <th scope="col" className="py-3 pe-4 text-start font-medium">
                  What it is
                </th>
                <th scope="col" className="w-1/3 py-3 pe-4 text-start font-medium">
                  Free
                </th>
                <th scope="col" className="w-1/3 py-3 text-start font-medium text-hs-accent-ink">
                  Premium
                </th>
              </tr>
            </thead>
            <tbody>
              {PREMIUM_ROWS.map((row) => (
                <tr key={row.what} className="border-b border-hs-line align-top">
                  <th scope="row" className="py-4 pe-4 text-start font-normal">
                    {row.what}
                  </th>
                  <td className="py-4 pe-4 leading-relaxed text-hs-ink-2">{row.free}</td>
                  <td className="py-4 leading-relaxed">{row.premium}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* The three subscriptions and their prices. Three plain columns under
            one rule, not three cards competing for a tick: nothing here is
            marked as the one to choose, because that is the reader's business
            and not ours. */}
        <div className="grid gap-px overflow-hidden rounded-hs-card border border-hs-line bg-hs-line md:grid-cols-3">
          {PREMIUM_PLANS.map((plan) => {
            const terms = book.premium[plan.id].terms;
            return (
              <div key={plan.id} className="flex flex-col gap-4 bg-hs-surface p-5 md:p-6">
                <div className="flex flex-col gap-1.5">
                  <h3 className="hs-display text-[17px] font-semibold leading-tight md:text-[18px]">
                    {plan.name}
                  </h3>
                  <p className="text-sm leading-relaxed text-hs-ink-2">{plan.who}</p>
                </div>
                <dl className="mt-auto flex flex-col gap-2 border-t border-hs-line pt-4">
                  {terms.map((term) => (
                    <div key={term.cycle} className="flex items-baseline justify-between gap-4">
                      <dt className="text-sm text-hs-ink-2">{TERM_WORDS[term.cycle]}</dt>
                      <dd className="font-mono text-base tabular-nums">
                        {writePriceRange(book, term.price)}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
            );
          })}
        </div>

        {/* The one place on this page where money is asked for, with the way out
            of it standing immediately beside the way in. */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <Button
            nativeButton={false}
            render={<Link href={href("/login", { query: { next: "/dashboard/premium" } })} />}
            size="touch"
          >
            Sign in to start Premium
          </Button>
          <p className="text-sm leading-relaxed text-hs-ink-2">
            Cancel any time, in two taps, from your dashboard. No phone call, no retention offer, no
            notice period.
          </p>
        </div>

        {/* The reader's own currency. It is the only thing on this page that
            depends on who is looking, so it arrives on its own. */}
        <Suspense fallback={<ReaderPriceNoteSkeleton />}>
          <ReaderPriceNote book={book} line={ownerMonthly.price} what="Premium for a month" />
        </Suspense>
      </section>

      {/* ── 4 · Spotlight, per mode ─────────────────────────────────────── */}
      <section aria-labelledby="spotlight" className="flex flex-col gap-8">
        <div className="flex max-w-hs-prose flex-col gap-4">
          <h2
            id="spotlight"
            className="hs-display text-[22px] font-semibold leading-tight md:text-[28px]"
          >
            Spotlight: three slots, one area, one cycle
          </h2>
          <p className="text-lg leading-[1.5] text-hs-ink-2 md:text-xl">
            A slot puts one listing in its own rail above the results for one neighbourhood, labelled
            &ldquo;Featured &middot; Paid placement&rdquo; wherever it appears. It buys position. It
            does not buy trust, it changes nothing a listing says, and it never moves a listing above
            a report.
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {MODES.map((mode) => {
            const plan = book.spotlight[mode];
            const words = CYCLE_WORDS[plan.cycle];
            const ladder = plan.slots.length === 3;
            return (
              <section
                key={mode}
                data-mode={mode}
                aria-label={`Spotlight in ${MODE_REGISTRY[mode].label}`}
                className="flex flex-col gap-5 rounded-hs-card border border-hs-line bg-hs-surface p-5 text-hs-ink md:p-6"
              >
                <div className="flex items-center gap-3">
                  <FeaturedArt size={32} tone="mode" />
                  <h3 className="hs-display text-[17px] font-semibold leading-tight text-hs-accent-ink md:text-[18px]">
                    {MODE_REGISTRY[mode].label}
                  </h3>
                </div>

                <p className="text-sm font-medium">
                  One cycle is {words.each}.
                </p>
                <p className="text-sm leading-relaxed text-hs-ink-2">{CYCLE_REASON[mode]}</p>

                <dl className="mt-auto flex flex-col gap-2 border-t border-hs-line pt-4">
                  {plan.slots.map((slot, index) => (
                    <div
                      key={ladder ? `slot-${index + 1}` : "any-slot"}
                      className="flex items-baseline justify-between gap-4"
                    >
                      <dt className="text-sm text-hs-ink-2">
                        {ladder ? `Slot ${index + 1}` : "Any of the three slots"}
                      </dt>
                      <dd className="font-mono text-base tabular-nums">
                        {writePriceRange(book, slot)}
                      </dd>
                    </div>
                  ))}
                </dl>
                <p className="text-xs leading-[1.45] tracking-[0.01em] text-hs-muted">
                  {words.per}, tax included
                  {ladder ? "." : ", depending on the city and the kind of work."}
                </p>
              </section>
            );
          })}
        </div>

        {/* The reader's own currency again, next to the second set of prices.
            A slot is bought outright rather than subscribed to, so somebody
            abroad needs the rough figure here as much as they do above. */}
        {cheapestWeekly ? (
          <Suspense fallback={<ReaderPriceNoteSkeleton />}>
            <ReaderPriceNote
              book={book}
              line={cheapestWeekly}
              what="The cheapest weekly slot"
              charged="A slot is charged in Indian rupees as well."
            />
          </Suspense>
        ) : null}

        <div className="flex max-w-hs-prose flex-col gap-3">
          <p className="text-base leading-relaxed">
            If a slot never showed, meaning no views at all in its first 48 hours, the money comes
            back in full, automatically, and nobody has to ask for it.
          </p>
          <p className="text-base leading-relaxed text-hs-ink-2">
            If a listing is held for review in the middle of a cycle and the review clears it, the fee
            is credited to the next cycle. If the review upholds the report, the fee is forfeited.
            Both outcomes are written here before anybody pays. Slots are bought from your dashboard,
            not from this page.
          </p>
        </div>
      </section>

      {/* ── 5 · Tax and invoices ────────────────────────────────────────── */}
      <section aria-labelledby="tax" className="flex flex-col gap-6">
        <h2
          id="tax"
          className="hs-display max-w-hs-prose text-[22px] font-semibold leading-tight md:text-[28px]"
        >
          Tax, and what the invoice says
        </h2>
        <div className="flex flex-col gap-8 md:flex-row md:items-start md:gap-12">
          <div className="flex max-w-hs-prose flex-1 flex-col gap-4">
            <p className="text-base leading-relaxed">
              Every price on this page is what leaves your account. Indian goods and services tax of{" "}
              {taxRateInWords(book)} is quoted inside the figure rather than added at the last step,
              so the amount you agreed to is the amount you are charged. An invoice is issued for
              every payment and carries the split, the company&rsquo;s legal details and its tax
              number.
            </p>
            {registeredForTax ? null : (
              <p className="text-base leading-relaxed text-hs-ink-2">
                {gstFact.whileMissing} The price does not rise on that day: the tax comes out of the{" "}
                {writePrice(book, ownerMonthly.price)} rather than being added to it, which is what
                a tax-inclusive price means.
              </p>
            )}
            <p className="text-base leading-relaxed text-hs-ink-2">
              Billing is in Indian rupees only for now. Card and account details are handled by our
              payment company and never reach us. Other currencies switch on when international
              payments do.
            </p>
            <p className="text-sm leading-relaxed">
              <Link
                href={href("/legal/refunds")}
                className="inline-flex min-h-hs-tap items-center text-hs-accent-ink underline underline-offset-4 focus-visible:hs-focus-ring"
              >
                Read the refunds and cancellation policy
              </Link>
            </p>
          </div>

          {/* One worked example, so the sentence above is checkable rather than
              a claim. The numbers are computed from the same price the plan
              table shows, so they cannot disagree with it. */}
          <table className="w-full min-w-64 border-collapse rounded-hs-card border border-hs-line bg-hs-surface text-sm md:w-auto md:shrink-0">
            <caption className="pb-3 text-start text-sm text-hs-ink-2">
              {registeredForTax
                ? "Premium Owner, one month, worked out"
                : "Premium Owner, one month, as the invoice will read once the registration exists"}
            </caption>
            <tbody>
              <tr className="border-b border-hs-line">
                <th scope="row" className="p-4 text-start font-normal text-hs-ink-2">
                  Before tax
                </th>
                <td className="p-4 text-end font-mono tabular-nums">
                  {formatMoney(tax.net, { locale: DEFAULT_LOCALE, fractions: "always" })}
                </td>
              </tr>
              <tr className="border-b border-hs-line">
                <th scope="row" className="p-4 text-start font-normal text-hs-ink-2">
                  Tax at {taxRateInWords(book)}
                </th>
                <td className="p-4 text-end font-mono tabular-nums">
                  {formatMoney(tax.tax, { locale: DEFAULT_LOCALE, fractions: "always" })}
                </td>
              </tr>
              <tr>
                <th scope="row" className="p-4 text-start font-medium">
                  What you pay
                </th>
                <td className="p-4 text-end font-mono font-medium tabular-nums">
                  {formatMoney(priceOf(book, ownerMonthly.price), {
                    locale: DEFAULT_LOCALE,
                    fractions: "always",
                  })}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* ── 6 · What we never do ────────────────────────────────────────── */}
      <section
        aria-labelledby="never"
        className="rounded-hs-card border border-hs-line bg-hs-accent-soft p-6 md:p-10"
      >
        <div className="flex flex-col gap-6 md:flex-row md:items-start md:gap-10">
          <Image
            src="/assets/icons/shared-safety-shield-512.webp"
            alt=""
            width={128}
            height={128}
            quality={72}
            className="size-20 shrink-0 md:size-32"
          />
          <div className="flex flex-col gap-5">
            <h2
              id="never"
              className="hs-display text-[24px] font-semibold leading-tight md:text-[32px]"
            >
              What we never do
            </h2>
            <ul className="flex max-w-hs-prose flex-col gap-3">
              {NEVER.map((line) => (
                <li key={line} className="flex gap-3 text-base leading-relaxed">
                  <span
                    aria-hidden="true"
                    className="mt-2 size-1.5 shrink-0 rounded-hs-pill bg-hs-accent"
                  />
                  <span>{line}</span>
                </li>
              ))}
            </ul>
            <p className="max-w-hs-prose text-sm leading-relaxed text-hs-ink-2">
              This is the whole business model. Two products, both bought by the side that is
              advertising, both cancellable, and no third way for us to make money out of a
              conversation between two people.{" "}
              <Link
                href={href("/trust")}
                className="text-hs-accent-ink underline underline-offset-4 focus-visible:hs-focus-ring"
              >
                What we check, and what we do not
              </Link>
            </p>
          </div>
        </div>
      </section>
    </article>
  );
}
