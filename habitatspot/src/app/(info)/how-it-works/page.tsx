import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { HowItWorksSteps } from "@/components/visuals/svg/HowItWorksSteps";
import { Button } from "@/components/ui/button";
import { MODES, MODE_REGISTRY, isMode, modePath, type Mode } from "@/features/mode-registry";
import { href } from "@/lib/href";
import { pageMetadata } from "@/server/seo";

/**
 * How it works.
 *
 * Plain English, because a founder may read this:
 *
 *  · The page has one tab per mode and three steps under it, and that is all
 *    the cleverness there is. The three steps are the approved drawing from the
 *    gallery — the same one the three mode home pages use — so a person who has
 *    already seen it on /stay recognises it here rather than learning a second
 *    picture of the same idea.
 *  · The tabs are ordinary links that put the mode in the web address
 *    (`/how-it-works?mode=buy`). No scripting is involved, so the page works on
 *    a locked-down browser, a tab can be sent to somebody as a link, and the
 *    back button does what a person expects.
 *  · "What we never do" is written as a promise in the first person — "we never
 *    take a cut" — and not as a disclaimer. A disclaimer protects us. A promise
 *    tells the reader what they are getting, and it happens to be the same
 *    sentence.
 *  · Nothing on this page is centred, no section shape is used twice, and there
 *    is not a single invented number on it.
 */
export const metadata: Metadata = pageMetadata({
  title: "How HabitatSpot works",
  description:
    "Search, message the owner or employer on this site, then agree between yourselves. Three steps in all three modes, what we never do, and where to start.",
  path: "/how-it-works",
});

/** The one line under each mode's tab, in that mode's own words. */
const MODE_LEAD: Record<Mode, string> = {
  stay: "A room, a PG bed or a whole flat, advertised by the person who owns or runs it. You read the listing, you write to them here, and you go and see it before any money changes hands.",
  buy: "Plots and homes put up by the owner. You read the papers in your own time, ask the owner your questions in writing, and walk the land before you decide anything.",
  jobs: "Local work advertised by the employer. Applying is free, the reply lands in the same conversation as the application, and nobody may ask a candidate for a fee at any point.",
};

/**
 * The promises, in the order they matter. Each one is a thing we do not do,
 * written as the thing you get.
 */
const NEVER = [
  {
    title: "We never take a cut",
    body: "No brokerage, no commission, no finder's fee, no percentage of rent or of a sale price. Owners and employers may pay us to be seen more often. That is the only money we take, and it never comes out of a deal.",
  },
  {
    title: "We never hold your money",
    body: "No deposit, no token amount, no advance, no escrow account. Money moves directly between the two of you, in your own way, and we are not a party to it.",
  },
  {
    title: "We never give your number away",
    body: "Phone numbers and email addresses are hidden on both sides of the conversation until the owner or employer chooses to unlock it. Typing a number into a message does not get around that.",
  },
  {
    title: "We never verify a title deed or an employer",
    body: "Every badge on this site names who declared it — the owner said it, the employer said it. We check that a listing follows our rules. We do not check land records, we are not a surveyor, and we say so rather than letting a badge imply otherwise.",
  },
  {
    title: "We never charge a candidate",
    body: "Not for applying, not for a shortlist, not for training, not for a security deposit. An employer who asks a candidate for money is breaking our rules, and reporting one takes about twenty seconds.",
  },
] as const;

export default function Page(props: PageProps<"/how-it-works">) {
  return (
    <article className="flex flex-col gap-hs-section">
      {/* ── 1 · What this is, in the first sixty words ──────────────────── */}
      <header className="flex max-w-hs-prose flex-col gap-5">
        <p className="text-xs leading-[1.3] font-medium tracking-[0.08em] text-hs-accent-ink uppercase">
          How it works
        </p>
        <h1 className="hs-display text-[30px] leading-[1.08] font-semibold tracking-[-0.015em] text-balance text-hs-ink md:text-[44px]">
          Three steps, and nobody in the middle
        </h1>
        <p className="text-lg leading-[1.5] text-hs-ink-2 md:text-xl">
          Find what you are after, write to the person who owns it or is hiring for it, then agree
          between yourselves. The whole conversation happens here, in writing, with both phone
          numbers hidden until one of you chooses otherwise. Searching, messaging and applying are
          free, and no broker is involved at any point.
        </p>
      </header>

      {/* ── 2 · One tab per mode, three steps under it ──────────────────── */}
      {/* The chosen mode comes out of the web address, which is runtime
          information, so this whole block streams in under the heading rather
          than holding the rest of the page up. */}
      <Suspense fallback={<StepsSkeleton />}>
        <ModeSteps searchParams={props.searchParams} />
      </Suspense>

      {/* ── 3 · The promise ─────────────────────────────────────────────── */}
      <section
        aria-labelledby="never"
        className="rounded-hs-card bg-hs-ground-2 p-6 md:p-10 lg:p-12"
      >
        <div className="flex max-w-hs-prose flex-col gap-4">
          <h2
            id="never"
            className="hs-display text-[22px] leading-tight font-semibold text-hs-ink md:text-[28px]"
          >
            Five things we will never do
          </h2>
          <p className="text-base leading-[1.6] text-hs-ink-2 md:text-lg">
            These are promises, not small print. If you ever find us breaking one of them, the report
            form takes about twenty seconds and a person reads every one.
          </p>
        </div>

        <dl className="mt-8 grid gap-x-12 gap-y-8 md:mt-10 md:grid-cols-2">
          {NEVER.map((promise) => (
            <div key={promise.title} className="flex flex-col gap-2 border-t border-hs-ink pt-5">
              <dt className="hs-display text-[18px] leading-[1.2] font-semibold text-hs-ink md:text-[20px]">
                {promise.title}
              </dt>
              <dd className="text-[15px] leading-[1.6] text-hs-ink-2">{promise.body}</dd>
            </div>
          ))}
        </dl>
      </section>

      {/* ── 4 · Start ───────────────────────────────────────────────────── */}
      <section aria-labelledby="start" className="flex flex-col gap-6">
        <div className="flex max-w-hs-prose flex-col gap-3">
          <h2
            id="start"
            className="hs-display text-[22px] leading-tight font-semibold text-hs-ink md:text-[28px]"
          >
            Start where you came for
          </h2>
          <p className="text-base leading-[1.6] text-hs-ink-2 md:text-lg">
            You do not need an account to search, to read a listing in full, or to see what a job
            pays. You need one only when you write your first message.
          </p>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
          {MODES.map((mode, index) => (
            <Button
              key={mode}
              nativeButton={false}
              render={<Link href={modePath.home(mode)} />}
              variant={index === 0 ? "default" : "outline"}
              size="touch"
            >
              {MODE_REGISTRY[mode].label}
            </Button>
          ))}
        </div>

        <p className="max-w-hs-prose text-sm leading-[1.6] text-hs-muted">
          Not sure which one?{" "}
          <Link href={href("/")} className="text-hs-accent-ink underline underline-offset-4">
            The front door explains all three in six words each
          </Link>
          , and you can change your mind at any time from the toggle at the top of the page.
        </p>
      </section>
    </article>
  );
}

/* ---------------------------------------------------------------------------
   The tabs and the three steps
   ------------------------------------------------------------------------ */

/** A shape roughly the height of the tabs and the row of three tiles. */
function StepsSkeleton() {
  return (
    <div aria-hidden="true" className="flex flex-col gap-8">
      <div className="h-hs-tap w-full max-w-md rounded-hs-control bg-hs-skeleton" />
      <div className="grid gap-6 md:grid-cols-3">
        {[0, 1, 2].map((tile) => (
          <div key={tile} className="aspect-square rounded-hs-card bg-hs-skeleton" />
        ))}
      </div>
    </div>
  );
}

type Search = Record<string, string | string[] | undefined>;

/** One value out of the address bar, whichever way the browser sent it. */
function one(search: Search, name: string): string {
  const value = search[name];
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

async function ModeSteps({ searchParams }: { searchParams: Promise<Search> }) {
  const search = await searchParams;
  const asked = one(search, "mode");
  // Anything that is not one of the three modes reads as Stay rather than as an
  // error. A mistyped tab in a shared link should still show somebody a page.
  const mode: Mode = isMode(asked) ? asked : "stay";
  const entry = MODE_REGISTRY[mode];

  return (
    <section aria-labelledby="steps" className="flex flex-col gap-6">
      <h2
        id="steps"
        className="hs-display max-w-hs-prose text-[22px] leading-tight font-semibold text-hs-ink md:text-[28px]"
      >
        The same three steps, whichever mode you are in
      </h2>

      {/* The tabs are links, not buttons, because each one is a real address
          somebody can bookmark or send. `aria-current` is what a screen reader
          announces as the one you are on. */}
      <nav aria-label="Choose a mode for these steps" className="flex flex-wrap gap-2">
        {MODES.map((each) => {
          const current = each === mode;
          return (
            <Link
              key={each}
              href={href("/how-it-works", { query: { mode: each } })}
              aria-current={current ? "page" : undefined}
              className={`inline-flex h-hs-tap items-center rounded-hs-control border px-5 text-[15px] font-medium transition-[background-color,border-color,color] hs-dur-fast ease-hs-out focus-visible:hs-focus-ring motion-reduce:transition-none ${
                current
                  ? "border-hs-accent bg-hs-accent text-hs-on-accent"
                  : "border-hs-line bg-hs-surface text-hs-ink-2 hover:border-hs-accent hover:text-hs-ink"
              }`}
            >
              {MODE_REGISTRY[each].label}
            </Link>
          );
        })}
      </nav>

      <p className="max-w-hs-prose text-base leading-[1.6] text-hs-ink-2 md:text-lg">
        {MODE_LEAD[mode]}
      </p>

      {/* The approved drawing. It knows each mode's three steps, draws itself,
          and holds its own movement — so nothing here animates it a second
          time. */}
      <div className="mt-2">
        <HowItWorksSteps mode={mode} />
      </div>

      <p className="max-w-hs-prose text-sm leading-[1.6] text-hs-muted">
        Step two is the one people ask about. The conversation stays on this site so that both of
        you can scroll back through what was actually agreed, and so that the {entry.counterparty}{" "}
        and the seeker each keep their number private until they decide to share it.
      </p>
    </section>
  );
}
