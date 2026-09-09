import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

import { Badge } from "@/components/visuals/svg/Badges";
import { MODES, MODE_REGISTRY } from "@/features/mode-registry";
import { href } from "@/lib/href";
import {
  IMPERSONATION_CLOCK,
  LAWFUL_ORDER_CLOCK,
  STANDARD_CLOCK,
  URGENT_CLOCK,
  hoursInWords,
} from "@/server/tickets/clocks";
import { OFFICER } from "@/server/tickets/grievance";
import { pageMetadata } from "@/server/seo";

import { TrustNav } from "./_nav";

/**
 * The Trust & Safety Centre — the page somebody opens when they are worried, or
 * cross, or have just been cheated, and the page a regulator opens first.
 *
 * Everything on it is pre-built and served from the deployment: it reads no
 * database and no cookie, so it is as fast as a page can be and it works
 * identically for somebody signed out. That is not an optimisation, it is the
 * requirement — this page has to be readable by a person who has been scammed
 * and has no account.
 */
// Built by the one builder in `src/server/seo`, so the canonical, the share
// picture and the indexing line cannot go missing from a hand-written head.
export const metadata: Metadata = pageMetadata({
  title: "Trust & Safety",
  description:
    "What each badge on HabitatSpot means and what we did not check, why money never passes between two users, how a report is handled and by when, and who to contact.",
  path: "/trust",
});

/** The badges, and the honest half: what we did not look at. */
const BADGES = [
  {
    kind: "owner" as const,
    what: "The person says they own the place, or run it themselves.",
    earned:
      "Earned after the account is 14 days old, has at most three live listings in one neighbourhood, and has no upheld report against it. It is lost automatically the moment any of those stops being true.",
    notChecked:
      "We have not seen a title deed, a rent agreement, an electricity bill or any identity document. Nobody has visited the place.",
  },
  {
    kind: "operator" as const,
    what: "A paying-guest house or hostel run as a business, with many beds at one address.",
    earned:
      "Given automatically to a listing shaped like a building rather than a room, so that real operators are not mistaken for brokers.",
    notChecked:
      "We have not checked a licence, a registration or a fire certificate.",
  },
  {
    kind: "agent" as const,
    what:
      "An agent whose registration number matched the public register of their state. Property sales only — there are no agents in Stay at all.",
    earned:
      "The number was typed in, its shape was checked and it was looked up. An agent can never hold the Direct Owner badge, and the Direct Owner Only filter is on by default.",
    notChecked:
      "We have not checked whether they are instructed on this particular property, or what they charge.",
  },
  {
    kind: "hired" as const,
    what: "Candidates confirmed in chat that this employer hired them.",
    earned: "Counted only from confirmations inside a conversation on this site.",
    notChecked:
      "We have not seen an offer letter, a payslip or a contract. It is a count of what people told us.",
  },
  {
    kind: "premium" as const,
    what: "The owner or employer pays us a monthly subscription.",
    earned: "An active subscription, and nothing else.",
    notChecked:
      "It says nothing whatever about the place, the job or the person. It is a receipt, not a recommendation.",
  },
  {
    kind: "featured" as const,
    what: "A paid position in a list, always labelled Featured · Paid placement.",
    earned: "A Spotlight slot bought for one area for one week.",
    notChecked:
      "A slot buys position, not standing. It never changes what a listing says, and it never moves a listing above a report.",
  },
];

/** The four things we never do with money, written as promises. */
const NEVER_MONEY = [
  "No payment between two users ever passes through this site — no rent, no deposit, no token amount, no advance.",
  "There is no escrow, no wallet and no holding account. We have nowhere to put your money even if we wanted it.",
  "We never send a booking code, a payment link or an account number. Anyone doing so on this site is not us.",
  "Employers never pay us for a candidate, and a candidate never pays anybody. There are no fees in Jobs at all.",
];

/** The safety advice per mode, in that mode's own colour. */
const MODE_ADVICE: Record<(typeof MODES)[number], readonly string[]> = {
  stay: [
    "Visit before you pay anything. A room that cannot be seen is a room that may not exist.",
    "Pay the owner directly, on the day, in a way you can prove — never in advance to hold it.",
    "If the price changes when you ask, that is the report, not a negotiation.",
  ],
  buy: [
    "Visit the plot or the property, and take somebody who knows the area.",
    "Check the title and the encumbrance at the official land records office yourself. A boundary drawn by an owner is not a survey.",
    "No token amount before the papers are read by your own lawyer.",
  ],
  jobs: [
    "No employer may charge you anything — not registration, not training, not a deposit, not a uniform.",
    "An interview at a house, a hotel room or after dark is worth refusing.",
    "Keep the conversation on this site until you have a written offer.",
  ],
};

export default function Page() {
  return (
    <article className="flex flex-col gap-hs-section">
      {/* ── The page itself ─────────────────────────────────────────────── */}
      <header className="flex max-w-hs-prose flex-col gap-5">
        <p className="text-xs font-medium uppercase tracking-[0.08em] text-hs-accent-ink">
          Trust and safety
        </p>
        <h1 className="hs-display text-[30px] font-semibold leading-[1.08] text-balance md:text-[44px]">
          What we checked, what we did not, and what to do when something is wrong
        </h1>
        <p className="text-lg leading-relaxed text-hs-ink-2 md:text-xl">
          HabitatSpot is an advertising medium. Owners, sellers and employers write their own adverts and
          deal with you directly. That is what makes it cheap; it is also why this page exists, so that
          nobody has to guess how much a badge is worth or how long a complaint takes.
        </p>
        <TrustNav current="centre" />
      </header>

      {/* ── 1 · Badges ──────────────────────────────────────────────────── */}
      <section aria-labelledby="badges" className="flex flex-col gap-8">
        <div className="flex max-w-hs-prose flex-col gap-3">
          <h2 id="badges" className="hs-display text-[22px] font-semibold leading-tight md:text-[28px]">
            What each badge means
          </h2>
          <p className="text-base leading-relaxed text-hs-ink-2">
            Every badge on this site is declared by the person who posted, or counted by us from something
            that happened here. Not one of them is a check of a document, because we do not ask for
            documents and we never will. Each one below says what it is, how it is earned, and — the part
            that matters — what nobody looked at.
          </p>
        </div>

        <dl className="flex flex-col">
          {BADGES.map((badge) => (
            <div
              key={badge.kind}
              className="grid gap-3 border-t border-hs-line py-6 md:grid-cols-[200px_1fr] md:gap-8"
            >
              <dt className="pt-1">
                <Badge kind={badge.kind} />
              </dt>
              <dd className="flex flex-col gap-2">
                <p className="text-base leading-relaxed">{badge.what}</p>
                <p className="text-sm leading-relaxed text-hs-ink-2">{badge.earned}</p>
                <p className="text-sm leading-relaxed text-hs-danger-ink">
                  <span className="font-medium">What we did not check: </span>
                  {badge.notChecked}
                </p>
              </dd>
            </div>
          ))}
        </dl>
      </section>

      {/* ── 2 · Money ───────────────────────────────────────────────────── */}
      <section
        aria-labelledby="money"
        className="rounded-hs-card border border-hs-line bg-hs-surface p-6 md:p-10"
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
            <h2 id="money" className="hs-display text-[24px] font-semibold leading-tight md:text-[32px]">
              We never handle money between users
            </h2>
            <p className="max-w-hs-prose text-lg leading-relaxed">
              Not once, not for a moment, not as a favour. The only money HabitatSpot ever takes is what an
              owner or an employer pays us for Premium or for a Spotlight slot, and that is paid to us,
              openly, from their own dashboard.
            </p>
            <ul className="flex max-w-hs-prose flex-col gap-3">
              {NEVER_MONEY.map((line) => (
                <li key={line} className="flex gap-3 text-base leading-relaxed">
                  <span aria-hidden="true" className="mt-2 size-1.5 shrink-0 rounded-hs-pill bg-hs-accent" />
                  <span>{line}</span>
                </li>
              ))}
            </ul>
            <p className="max-w-hs-prose text-sm leading-relaxed text-hs-ink-2">
              This is the single most useful thing to know about us. Almost every attempt to cheat somebody
              on a marketplace begins with a payment before a meeting. On HabitatSpot there is no payment
              before a meeting, because there is no payment at all.
            </p>
          </div>
        </div>
      </section>

      {/* ── 3 · How a report is handled ─────────────────────────────────── */}
      <section aria-labelledby="reports" className="flex flex-col gap-8">
        <div className="flex max-w-hs-prose flex-col gap-3">
          <h2 id="reports" className="hs-display text-[22px] font-semibold leading-tight md:text-[28px]">
            How a report is handled
          </h2>
          <p className="text-base leading-relaxed text-hs-ink-2">
            You do not need an account to report something, and you get a reference the same second. Here is
            what happens after that, and by when.
          </p>
        </div>

        <ol className="grid gap-px overflow-hidden rounded-hs-card border border-hs-line bg-hs-line md:grid-cols-4">
          {[
            {
              step: "Received",
              body: "The moment the form is sent you have a reference. Keep it: it is how you follow the complaint, with no account and no password.",
            },
            {
              step: "Weighed",
              body: "Reports are weighed, never counted. A report from a long-standing account counts more than a new one; everybody behind one address and device counts once; somebody advertising in the same street counts for very little.",
            },
            {
              step: "Acted on",
              body: "Enough weight, or one report of unlawful content, and the listing comes down while a person looks. Something paid for is never taken down automatically — it is pushed down the list and goes to a human instead.",
            },
            {
              step: "Answered",
              body: "The owner is told which rule fired and can appeal in one tap. You see the decision on your tracker page, including when the decision was that we did nothing, and why.",
            },
          ].map((stage, index) => (
            <li key={stage.step} className="flex flex-col gap-2 bg-hs-ground p-5">
              <span className="font-mono text-[13px] tabular-nums text-hs-muted">
                {String(index + 1).padStart(2, "0")}
              </span>
              <h3 className="hs-display text-[17px] font-semibold leading-tight md:text-[18px]">
                {stage.step}
              </h3>
              <p className="text-sm leading-relaxed text-hs-ink-2">{stage.body}</p>
            </li>
          ))}
        </ol>

        <div className="max-w-hs-prose overflow-x-auto">
          <table className="w-full border-collapse text-start text-sm">
            <caption className="pb-3 text-start text-sm text-hs-ink-2">
              The clocks we hold ourselves to. Every one of them is printed on the complaint itself, so you
              can see whether we kept it.
            </caption>
            <thead>
              <tr className="border-b border-hs-line">
                <th scope="col" className="py-2 pe-4 text-start font-medium">
                  What it is
                </th>
                <th scope="col" className="py-2 pe-4 text-start font-medium">
                  We reply within
                </th>
                <th scope="col" className="py-2 text-start font-medium">
                  Settled within
                </th>
              </tr>
            </thead>
            <tbody>
              {[STANDARD_CLOCK, IMPERSONATION_CLOCK, URGENT_CLOCK, LAWFUL_ORDER_CLOCK].map((clock) => (
                <tr key={clock.label} className="border-b border-hs-line align-top">
                  <th scope="row" className="py-3 pe-4 text-start font-normal">
                    {clock.label}
                  </th>
                  <td className="py-3 pe-4 font-mono tabular-nums">
                    {hoursInWords(clock.acknowledgeHours)}
                  </td>
                  <td className="py-3 font-mono tabular-nums">{hoursInWords(clock.resolveHours)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* ── 4 · Safety advice, per mode ─────────────────────────────────── */}
      <section aria-labelledby="advice" className="flex flex-col gap-8">
        <h2 id="advice" className="hs-display max-w-hs-prose text-[22px] font-semibold leading-tight md:text-[28px]">
          Three pieces of advice for each side of the site
        </h2>
        <div className="grid gap-4 md:grid-cols-3">
          {MODES.map((mode) => (
            <section
              key={mode}
              data-mode={mode}
              aria-label={MODE_REGISTRY[mode].label}
              className="flex flex-col gap-4 rounded-hs-card border border-hs-line bg-hs-surface p-5"
            >
              <h3 className="hs-display text-[17px] font-semibold leading-tight text-hs-accent-ink md:text-[18px]">
                {MODE_REGISTRY[mode].label}
              </h3>
              <ul className="flex flex-col gap-3">
                {MODE_ADVICE[mode].map((line) => (
                  <li key={line} className="text-sm leading-relaxed text-hs-ink-2">
                    {line}
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </section>

      {/* ── 5 · Who to contact ──────────────────────────────────────────── */}
      <section aria-labelledby="contact" className="flex flex-col gap-6">
        <div className="flex max-w-hs-prose flex-col gap-3">
          <h2 id="contact" className="hs-display text-[22px] font-semibold leading-tight md:text-[28px]">
            Who to contact, and which route to take
          </h2>
          <p className="text-base leading-relaxed text-hs-ink-2">
            Complaints are answered by {OFFICER.name}, {OFFICER.role}. Not a department, not a queue — a
            named person, because that is what the law asks for and it is also the only honest way to run a
            company this size.
          </p>
        </div>

        {/* A list of doors rather than a row of cards: the page already has one
            three-column block, and repeating the shape is what makes a page
            look assembled from parts rather than designed. */}
        <ul className="overflow-hidden rounded-hs-card border border-hs-line bg-hs-surface">
          {[
            {
              path: "/trust/report" as const,
              when: "Something on the site is wrong",
              title: "Report a listing, a job or a person",
              body: "Works with no account. A reference appears the same second, on a page that follows it.",
            },
            {
              path: "/trust/grievance" as const,
              when: "We got it wrong",
              title: `Complain to ${OFFICER.name}`,
              body: "A decision we made, a report we did not act on, or your own information. Answered within 15 days, usually far sooner.",
            },
            {
              path: "/trust/takedown" as const,
              when: "You are a court or a government department",
              title: "Lawful orders and government notices",
              body: "An order from a verified sender domain is acted on within 3 hours. Not the route for an ordinary complaint.",
            },
          ].map((door, index) => (
            <li key={door.path} className={index === 0 ? "" : "border-t border-hs-line"}>
              <Link
                href={href(door.path)}
                className="group/door flex flex-col gap-1.5 p-5 transition-[background-color] hs-dur-fast ease-hs-out hover:bg-hs-accent-soft focus-visible:hs-focus-ring motion-reduce:transition-none md:p-6"
              >
                <span className="text-xs font-medium uppercase tracking-[0.08em] text-hs-muted">
                  {door.when}
                </span>
                <span className="hs-display flex items-center gap-2 text-[17px] font-semibold md:text-[18px]">
                  {door.title}
                  <span
                    aria-hidden="true"
                    className="text-hs-accent-ink transition-transform hs-dur-fast ease-hs-out group-hover/door:translate-x-0.5 motion-reduce:transition-none motion-reduce:group-hover/door:translate-x-0"
                  >
                    &rarr;
                  </span>
                </span>
                <span className="text-sm leading-relaxed text-hs-ink-2">{door.body}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </article>
  );
}
