import { cookies, headers } from "next/headers";

import { formatListingPrice } from "@/lib/format";
import { localeFor } from "@/lib/locale";
import { REGION_HEADERS, regionFromCookies, resolveRegion } from "@/lib/region";
import { approximateRates, priceOf, type PriceBook, type PriceLine } from "@/server/pricing";

/**
 * The one line on this page that depends on who is reading it.
 *
 * Plain English, because a founder may read this:
 *
 *  · Everything else on the pricing page is the same for everybody and is built
 *    once, ahead of time. This line is not: it needs to know which country the
 *    visitor is in, which is a question that can only be answered while they are
 *    on the page. So it arrives a moment later, in its own boundary, with a
 *    grey bar of exactly its own height in the meantime. Nothing on the page
 *    moves when it lands.
 *  · It always says the same true thing first — we charge in Indian rupees —
 *    and adds a rough figure in the reader's own currency only when we have a
 *    fresh rate. **A stale rate hides the second half rather than showing a
 *    wrong number** (product spec §6). Somebody in India sees the first half on
 *    its own, which is all there is to say to them.
 *  · The rupee price is printed in the page itself, above this line, so a
 *    browser with scripting switched off still shows a real price.
 */

export type ReaderPriceNoteProps = {
  book: PriceBook;
  /** The price the rough conversion is worked out from. */
  line: PriceLine;
  /** What that price is for, in running words: "Premium for a month". */
  what: string;
  /**
   * The sentence the note opens with. The page uses this note twice, once under
   * the subscriptions and once under the slots, and says the rupee promise in
   * different words each time rather than repeating one sentence verbatim.
   */
  charged?: string;
};

/** The height of the note, so its waiting bar and the note itself agree. */
const NOTE_CLASS = "flex min-h-10 items-center text-sm leading-relaxed text-hs-ink-2";

export async function ReaderPriceNote({
  book,
  line,
  what,
  charged = "Charged in Indian rupees, wherever you are.",
}: ReaderPriceNoteProps) {
  const [cookieStore, headerList] = await Promise.all([cookies(), headers()]);
  const region = resolveRegion(
    headerList.get(REGION_HEADERS.country),
    regionFromCookies((name) => cookieStore.get(name)?.value),
  );

  // Nothing to convert for a reader who is already on rupees.
  if (region.currency === book.currency) {
    return <p className={NOTE_CLASS}>{charged}</p>;
  }

  const rates = await approximateRates(book.currency);
  const price = formatListingPrice(priceOf(book, line), {
    locale: localeFor(region.country),
    readerCurrency: region.currency,
    rates,
    now: new Date(),
  });

  if (price.approximate === null) {
    return <p className={NOTE_CLASS}>{charged}</p>;
  }

  return (
    <p className={NOTE_CLASS}>
      {charged}{" "}
      {what} is about{" "}
      <span className="font-mono tabular-nums">
        {price.approximate.replace("≈ ", "")}
      </span>{" "}
      where you are. That figure is approximate; the rupee figure is the one
      that leaves your account.
    </p>
  );
}

/** The grey bar that holds the place of that line while it is being worked out. */
export function ReaderPriceNoteSkeleton() {
  return (
    <div className={NOTE_CLASS} aria-hidden="true">
      <span className="h-3 w-64 max-w-full rounded-hs-bar bg-hs-skeleton" />
    </div>
  );
}
