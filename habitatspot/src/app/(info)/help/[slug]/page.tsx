import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import {
  HELP_SLUGS,
  helpAnswer,
  helpAnswerPath,
  helpSectionAnchor,
  helpSectionFor,
} from "@/content/help";
import type { HelpAnswer, HelpSection } from "@/content/help";
import { href } from "@/lib/href";
import { pageMetadata } from "@/server/seo";

import { AskUs } from "../_ask-us";

/**
 * One answer, on its own page.
 *
 * Plain English, because a founder may read this:
 *
 *  · Somebody searching the internet for "do I pay brokerage on HabitatSpot"
 *    should land on the answer itself, not on a page of thirty questions with
 *    theirs somewhere in it. So every answer has its own address, its own
 *    title, and its own share picture.
 *  · The page is plain text at the reading width. There is no frequently-asked-
 *    questions markup on it: the question and the answer are what a person
 *    reads and what a machine reads, with no second invisible copy to keep in
 *    step.
 *  · All of them are built ahead of time, from the list in `src/content/help`.
 */

/** Every answer's address, built in advance at deploy time. */
export function generateStaticParams(): { slug: string }[] {
  return HELP_SLUGS.map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: PageProps<"/help/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const answer = helpAnswer(slug);
  if (!answer) return {};

  // The one builder in `src/server/seo` writes the title, the description, the
  // self-referencing canonical, the share picture and the indexing line, so an
  // answer page cannot quietly go missing a canonical.
  return pageMetadata({
    title: answer.question,
    description: answer.summary,
    path: `/help/${answer.slug}`,
    ogType: "article",
  });
}

// See the note in this group's layout: the mode provider in the root layout
// reads the address, so an address with a changing piece in it is allowed to
// take a moment before it appears.
export const instant = false;

export default async function Page({ params }: PageProps<"/help/[slug]">) {
  const { slug } = await params;
  const answer = helpAnswer(slug);
  const section = helpSectionFor(slug);
  if (!answer || !section) notFound();

  return <HelpAnswerView answer={answer} section={section} />;
}

function HelpAnswerView({ answer, section }: { answer: HelpAnswer; section: HelpSection }) {
  const siblings = section.answers.filter((other) => other.slug !== answer.slug);

  return (
    <article className="flex flex-col gap-hs-section">
      <header className="flex max-w-hs-prose flex-col gap-5">
        {/* Where this sits, as ordinary links rather than a decorative trail. */}
        <nav aria-label="Where this answer sits" className="flex flex-wrap items-center gap-2 text-sm">
          <Link
            href={href("/help")}
            className="inline-flex min-h-hs-tap items-center text-hs-accent-ink underline underline-offset-4 focus-visible:hs-focus-ring"
          >
            Help centre
          </Link>
          <span aria-hidden="true" className="text-hs-muted">
            /
          </span>
          <Link
            href={href("/help", { hash: helpSectionAnchor(section.id) })}
            className="inline-flex min-h-hs-tap items-center text-hs-accent-ink underline underline-offset-4 focus-visible:hs-focus-ring"
          >
            {section.title}
          </Link>
        </nav>

        <h1 className="hs-display text-[28px] leading-[1.1] font-semibold text-hs-ink md:text-[40px]">
          {answer.question}
        </h1>
        <p className="text-lg leading-[1.5] text-hs-ink-2 md:text-xl">{answer.summary}</p>
      </header>

      <div className="flex max-w-hs-prose flex-col gap-5">
        {answer.answer.map((paragraph) => (
          <p key={paragraph} className="text-base leading-[1.7] text-hs-ink md:text-lg">
            {paragraph}
          </p>
        ))}

        {answer.points ? (
          <ul className="flex flex-col gap-3 border-s-2 border-hs-line ps-6">
            {answer.points.map((point) => (
              <li key={point} className="text-base leading-[1.6] text-hs-ink-2 md:text-lg">
                {point}
              </li>
            ))}
          </ul>
        ) : null}
      </div>

      {answer.seeAlso && answer.seeAlso.length > 0 ? (
        <section aria-labelledby="see-also" className="flex max-w-hs-prose flex-col gap-4">
          <h2 id="see-also" className="hs-display text-[20px] leading-[1.2] font-semibold text-hs-ink">
            Where to go next
          </h2>
          <ul className="flex flex-col gap-2">
            {answer.seeAlso.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className="inline-flex min-h-hs-tap items-center text-base text-hs-accent-ink underline underline-offset-4 focus-visible:hs-focus-ring"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {siblings.length > 0 ? (
        <section aria-labelledby="more-in-section" className="flex max-w-hs-prose flex-col gap-4">
          <h2
            id="more-in-section"
            className="hs-display text-[20px] leading-[1.2] font-semibold text-hs-ink"
          >
            More in {section.title}
          </h2>
          <ul className="flex flex-col">
            {siblings.map((other) => (
              <li key={other.slug} className="border-t border-hs-line last:border-b">
                <Link
                  href={helpAnswerPath(other.slug)}
                  className="group flex flex-col gap-1 py-4 transition-colors hs-dur-fast ease-hs-out focus-visible:hs-focus-ring motion-reduce:transition-none"
                >
                  <span className="text-base leading-[1.5] font-medium text-hs-ink group-hover:text-hs-accent-ink">
                    {other.question}
                  </span>
                  <span className="text-sm leading-[1.6] text-hs-ink-2">{other.summary}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <AskUs />
    </article>
  );
}
