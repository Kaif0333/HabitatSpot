"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef } from "react";

import { SectionHead } from "@/components/sections/SectionHead";
import { useMode } from "@/components/mode/ModeProvider";
import { formatMoney, money } from "@/lib/money";
import { convertArea } from "@/lib/units";
import { LazyOnApproach } from "./LazyOnApproach";
import { PRICE } from "./copy";

/**
 * Section 4 — "price per unit, on every listing".
 *
 * The deed card turns itself over, once, as the section arrives. That is the
 * whole idea of the section rather than decoration on top of it: the front of
 * the card is the paper a seller waves at you, and the back is the arithmetic
 * we insist on printing. Turning it over IS the argument, so the page performs
 * it rather than describing it.
 *
 * It happens exactly once. Scroll back up and down and the card stays as you
 * left it; it is yours to turn from then on, by pointer, by click, or with the
 * keyboard. Asked for reduced motion, the card does not turn at all and the
 * same figures stand in a panel beside it — nothing is missing, the page is
 * calmer.
 */

const DeedCard3D = dynamic(
  () => import("@/components/visuals/three/DeedCard3D").then((m) => m.DeedCard3D),
  { ssr: false },
);

/* ---------------------------------------------------------------------------
   The worked example.

   Two figures are given — a price and an area — and every other number on the
   card is worked out from them here, in code, so the arithmetic on the page is
   arithmetic that actually happened. Rupees, because the pilot city is
   Hyderabad and the card says so in as many words.
   ------------------------------------------------------------------------ */

const EXAMPLE_LOCALE = "en-IN";
const EXAMPLE_CURRENCY = "INR";
/** ₹38,50,000, held the way money is held everywhere on this site: whole paise. */
const ASKING_MINOR = 3_850_000 * 100;
/** The area the owner declared, in square feet. */
const AREA_SQFT = 1200;

const AREA_SQM = convertArea(AREA_SQFT, "sqft", "sqm");
const PER_SQFT_MINOR = Math.round(ASKING_MINOR / AREA_SQFT);
const PER_SQM_MINOR = Math.round(ASKING_MINOR / AREA_SQM);

const asMoney = (minor: number) =>
  formatMoney(money(minor, EXAMPLE_CURRENCY), { locale: EXAMPLE_LOCALE });

const numbers = new Intl.NumberFormat(EXAMPLE_LOCALE, { maximumFractionDigits: 0 });
const oneDecimal = new Intl.NumberFormat(EXAMPLE_LOCALE, { maximumFractionDigits: 1 });

const ROWS: ReadonlyArray<readonly [string, string]> = [
  ["Asking price", asMoney(ASKING_MINOR)],
  [
    "Plot area, owner-declared",
    `${numbers.format(AREA_SQFT)} sq ft · ${oneDecimal.format(AREA_SQM)} sq m`,
  ],
  ["Price per sq ft", asMoney(PER_SQFT_MINOR)],
  ["Price per sq m", asMoney(PER_SQM_MINOR)],
];

/** What is printed on the back of the card, and read out either way. */
function PriceBreakdown() {
  return (
    <div className="rounded-hs-photo bg-hs-surface p-4 text-hs-ink">
      <p className="hs-display text-[15px] leading-tight font-semibold">{PRICE.backHeading}</p>
      <dl className="mt-3 flex flex-col gap-2 text-[13px]">
        {ROWS.map(([label, value]) => (
          <div key={label} className="flex items-baseline justify-between gap-4">
            <dt className="text-hs-muted">{label}</dt>
            <dd className="hs-tabular font-medium">{value}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-3 text-[11px] leading-snug text-hs-muted">{PRICE.exampleNote}</p>
    </div>
  );
}

/**
 * Turn the card over once, when the section arrives.
 *
 * The deed card is a shared visual with its own keyboard and pointer handling;
 * the way a page asks it to turn is the same press a reader would make. So
 * that is what happens here — one press, the first time the section is on
 * screen, and never again.
 *
 * (A neater version of this would be a small "turn yourself over when seen"
 * option on the card itself. That belongs to the card's own ticket, and is
 * listed in this ticket's report.)
 */
function useFlipOnceWhenSeen(host: React.RefObject<HTMLDivElement | null>, skip: boolean) {
  useEffect(() => {
    const element = host.current;
    if (!element || skip) return;

    let done = false;
    // With no observer in this browser the section counts as seen at once,
    // because a missing feature must never leave the explanation unplayed.
    let seen = typeof IntersectionObserver === "undefined";
    let watcher: MutationObserver | null = null;
    let approach: IntersectionObserver | null = null;

    const stop = () => {
      watcher?.disconnect();
      approach?.disconnect();
    };

    const press = () => {
      if (done || !seen) return;
      const card = element.querySelector<HTMLElement>('[role="button"][aria-pressed]');
      if (!card) return;
      done = true;
      card.click();
      stop();
    };

    // The card's code is fetched as the reader approaches, so on a slow
    // connection it can land seconds after the section itself. Rather than
    // guessing how long that takes, watch the space it will fill and turn it
    // the moment it is there — however long the fetch took.
    watcher = new MutationObserver(press);
    watcher.observe(element, { childList: true, subtree: true });

    if (typeof IntersectionObserver !== "undefined") {
      approach = new IntersectionObserver(
        (entries) => {
          if (!entries.some((entry) => entry.isIntersecting)) return;
          seen = true;
          press();
        },
        { threshold: 0.45 },
      );
      approach.observe(element);
    }

    press();
    return stop;
  }, [host, skip]);
}

export function BuyPricePerUnit({ headingId }: { headingId: string }) {
  const { reducedMotion } = useMode();
  const host = useRef<HTMLDivElement>(null);
  useFlipOnceWhenSeen(host, reducedMotion);

  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-8 md:gap-10">
      <div className="grid gap-8 lg:grid-cols-[minmax(0,20rem)_minmax(0,1fr)] lg:gap-16">
        <div className="flex flex-col gap-6">
          <SectionHead
            overline={PRICE.overline}
            heading={PRICE.heading}
            lead={PRICE.lead}
            headingId={headingId}
          />
          <p className="text-[13px] leading-[1.45] text-hs-muted">{PRICE.declaredNote}</p>
        </div>

        <div ref={host}>
          <LazyOnApproach minHeight={420} className="flex w-full items-center justify-center">
            <DeedCard3D breakdown={<PriceBreakdown />} />
          </LazyOnApproach>
          {reducedMotion ? null : (
            <p className="mt-4 text-[13px] leading-[1.45] text-hs-muted">{PRICE.turnHint}</p>
          )}
        </div>
      </div>
    </section>
  );
}
