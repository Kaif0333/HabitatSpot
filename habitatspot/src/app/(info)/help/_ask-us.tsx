import Link from "next/link";

import { Button } from "@/components/ui/button";
import { href } from "@/lib/href";

/**
 * "Ask us instead" — the block that ends every page of the help centre, and the
 * block a search with no match turns into straight away.
 *
 * Plain English: the worst thing a help centre can say to somebody who has just
 * typed their problem in and found nothing is "try another word". They have
 * already tried the words they have. So the answer to an empty search is a way
 * to reach a person, in the same place on the screen, with no extra step.
 *
 * It also splits the two doors honestly. An ordinary question goes to the
 * contact form. Something that has gone wrong — a fee demanded, a threat, an
 * advert that is not what it says — goes to the report form, because that one
 * opens a ticket with a number and a clock on it.
 */

export type AskUsProps = {
  /** What was typed, when this block is standing in for an empty result. */
  query?: string;
};

export function AskUs({ query }: AskUsProps) {
  const searched = query?.trim();

  return (
    <section
      aria-labelledby="ask-us"
      className="rounded-hs-card border border-hs-line bg-hs-ground-2 p-6 md:p-10"
    >
      <div className="flex max-w-hs-prose flex-col gap-4">
        <h2
          id="ask-us"
          className="hs-display text-[24px] leading-[1.1] font-semibold text-hs-ink md:text-[30px]"
        >
          {searched ? "No answer here matches that" : "Not answered here?"}
        </h2>

        <p className="text-base leading-[1.6] text-hs-ink-2 md:text-lg">
          {searched ? (
            <>
              Nothing in the help centre covers{" "}
              <span className="font-medium text-hs-ink">&ldquo;{searched}&rdquo;</span>. Rather than
              ask you to guess another word, send us the question — a person reads it, and the answer
              usually ends up here for the next person.
            </>
          ) : (
            <>
              Send us the question. A person reads it, and if it turns out to be a question people
              keep asking, the answer is added to this page.
            </>
          )}
        </p>

        <div className="mt-2 flex flex-wrap items-center gap-3">
          <Button nativeButton={false} render={<Link href={href("/contact")} />} size="touch">
            Ask us a question
          </Button>
          <Button
            nativeButton={false}
            render={<Link href={href("/trust/report")} />}
            variant="outline"
            size="touch"
          >
            Report something instead
          </Button>
        </div>

        <p className="text-sm leading-[1.6] text-hs-muted">
          Somebody asking you for money, an advert that is not what it says, a threat, or anybody
          claiming to be us: use the report form. It opens a ticket with a number the same second,
          and you do not need an account.
        </p>
      </div>
    </section>
  );
}
