import type { Mode } from "@/features/mode-registry";
import { BROKERAGE_COPY } from "./copy";

/**
 * The zero-brokerage promise strip.
 *
 * Plain English: three short promises under three hairlines. No box, no card,
 * no picture, no button — it is the quietest thing on the page on purpose,
 * because it is the sentence the whole business is built on and it should read
 * as a statement of fact rather than as an advertisement.
 *
 * Like the safety strip, it never moves and it is in the page the server
 * sends. A promise that fades in is a promise somebody can scroll past before
 * it has arrived.
 *
 * The three headings are the same three the front door uses, word for word:
 * "No brokerage. No money between users. You talk to the owner yourself." —
 * with "owner" becoming "employer" in Jobs, which is the mode registry's own
 * word for the person on the other end.
 */

export type ZeroBrokeragePromiseProps = {
  mode: Mode;
  className?: string;
};

export function ZeroBrokeragePromise({ mode, className = "" }: ZeroBrokeragePromiseProps) {
  const copy = BROKERAGE_COPY[mode];
  const headingId = `promise-${mode}`;

  return (
    <section aria-labelledby={headingId} className={className}>
      <h2
        id={headingId}
        className="text-xs leading-[1.3] font-medium tracking-[0.08em] text-hs-accent-ink uppercase"
      >
        {copy.overline}
      </h2>
      <ul className="mt-8 grid gap-8 md:grid-cols-3 md:gap-12">
        {copy.lines.map((line) => (
          <li key={line.title} className="flex flex-col gap-3 border-t border-hs-ink pt-5">
            <h3 className="hs-display text-[22px] leading-[1.2] font-semibold text-hs-ink md:text-[26px]">
              {line.title}
            </h3>
            <p className="text-base leading-[1.6] text-hs-ink-2">{line.body}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
