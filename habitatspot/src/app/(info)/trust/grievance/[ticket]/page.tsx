import type { Metadata } from "next";
import Link from "next/link";
import { headers } from "next/headers";
import { Suspense } from "react";

import { SpotScene } from "@/components/visuals/spot/scenes/SpotScene";
import { formatDateTime } from "@/lib/format";
import { href } from "@/lib/href";
import { APPELLATE_WINDOW_DAYS } from "@/server/tickets/clocks";
import { OFFICER } from "@/server/tickets/grievance";
import { HONEYPOT_FIELD } from "@/server/tickets/honeypot";
import { normaliseTicketReference } from "@/server/tickets/reference";
import { privatePageMetadata } from "@/server/seo";
import type { TimelineStep } from "@/server/tickets/timeline";

import { TrustNav } from "../../_nav";

/**
 * Following one complaint.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * The rule that shapes every line of this page: **an unknown reference must
 * look exactly like a known one that this reader may not see.** So there is one
 * "nothing to show" screen and it is used for every reason there could be — a
 * mistyped reference, a reference that never existed, a reference belonging to
 * somebody else. Same words, same page, same ordinary status code. Anything
 * else would turn this page into a way of finding out which references exist.
 *
 * The second rule: the web address *is* the key. There is no account and no
 * password, because the person who was cheated usually has neither. A link that
 * is the key can also be forwarded by mistake, so this page shows only where
 * the complaint has got to — never the words somebody typed, never who they
 * are, never what they reported.
 *
 * How it reads the complaint: through our own route handler at
 * `/api/tickets/{reference}`, because a signed-out read needs rights that no
 * page is allowed to hold. See the note in `src/app/api/tickets/_shared.ts`.
 * ─────────────────────────────────────────────────────────────────────────────
 */
// One complaint, followed by whoever holds the reference. Never listed: the
// reference is the key, and a key can be forwarded by mistake.
export const metadata: Metadata = privatePageMetadata({
  title: "Ticket",
  path: "/trust/grievance",
});

/**
 * The newer caching model wants one example of an address with a changing piece
 * so it can check the page comes out with something on it. Real references only
 * exist once somebody has complained, so this stand-in is the example — and it
 * renders the ordinary "nothing to show" screen, which is exactly right.
 */
export function generateStaticParams() {
  return [{ ticket: "example" }];
}

export const instant = false;

export default function Page(props: PageProps<"/trust/grievance/[ticket]">) {
  return (
    <article className="flex max-w-hs-prose flex-col gap-10">
      <header className="flex flex-col gap-5">
        <p className="text-xs font-medium uppercase tracking-[0.08em] text-hs-accent-ink">
          Trust and safety
        </p>
        <h1 className="hs-display text-[30px] font-semibold leading-[1.08] text-balance md:text-[44px]">
          Following your complaint
        </h1>
        <TrustNav current="tracker" />
      </header>

      <Suspense fallback={<TrackerSkeleton />}>
        <Tracker params={props.params} searchParams={props.searchParams} />
      </Suspense>
    </article>
  );
}

/** A shape the height of the timeline, so nothing on the page jumps. */
function TrackerSkeleton() {
  return (
    <div aria-hidden="true" className="flex flex-col gap-4">
      <div className="h-24 rounded-hs-card bg-hs-skeleton" />
      {[0, 1, 2, 3].map((row) => (
        <div key={row} className="h-20 rounded-hs-control bg-hs-skeleton" />
      ))}
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
 * Reading the complaint
 * ───────────────────────────────────────────────────────────────────────── */

type TrackerAnswer =
  | { state: "found"; ticket: PublicTicketView; steps: readonly TimelineStep[] }
  | { state: "nothing" }
  | { state: "unavailable" };

type PublicTicketView = {
  reference: string;
  kind: string;
  about: string;
  status: string;
  resolveDueAt: string;
  outcome: string | null;
};

/** Where this same site is answering, as this request saw it. */
async function ownOrigin(): Promise<string> {
  const headerList = await headers();
  const host = headerList.get("x-forwarded-host") ?? headerList.get("host") ?? "127.0.0.1";
  const protocol = headerList.get("x-forwarded-proto") ?? (host.startsWith("localhost") || host.startsWith("127.") ? "http" : "https");
  return `${protocol}://${host}`;
}

async function readTicket(reference: string): Promise<TrackerAnswer> {
  // Tidied here as well as on the server, so a reference that is not one costs
  // nothing at all — and is answered exactly like a reference that is.
  const tidy = normaliseTicketReference(reference);
  if (!tidy) return { state: "nothing" };

  try {
    const answer = await fetch(`${await ownOrigin()}/api/tickets/${tidy}`, {
      headers: { accept: "application/json" },
      cache: "no-store",
    });
    if (!answer.ok) return { state: "unavailable" };

    const body = (await answer.json()) as {
      found: boolean;
      ticket?: PublicTicketView;
      steps?: readonly TimelineStep[];
    };
    if (!body.found || !body.ticket || !body.steps) return { state: "nothing" };
    return { state: "found", ticket: body.ticket, steps: body.steps };
  } catch {
    // Our own trouble, not this person's. Saying "no such reference" here would
    // be a lie, and a worrying one.
    return { state: "unavailable" };
  }
}

type Search = Record<string, string | string[] | undefined>;

function one(search: Search, name: string): string {
  const value = search[name];
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

async function Tracker({
  params,
  searchParams,
}: {
  params: Promise<{ ticket: string }>;
  searchParams: Promise<Search>;
}) {
  const [{ ticket: reference }, search] = await Promise.all([params, searchParams]);
  const answer = await readTicket(reference);

  if (answer.state === "unavailable") return <Unavailable />;
  if (answer.state === "nothing") return <NothingToShow />;

  const isNew = one(search, "new") === "1";
  const added = one(search, "added") === "1";
  const problem = one(search, "problem");

  return (
    <div className="flex flex-col gap-10">
      {isNew ? <JustFiled reference={answer.ticket.reference} /> : null}

      <section aria-labelledby="summary" className="flex flex-col gap-4">
        <h2 id="summary" className="sr-only">
          Your complaint
        </h2>
        <dl className="flex flex-col gap-3 rounded-hs-card border border-hs-line bg-hs-surface p-5 text-[15px] leading-relaxed">
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <dt className="font-medium">Reference</dt>
            <dd className="font-mono text-[17px] tabular-nums">{answer.ticket.reference}</dd>
          </div>
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <dt className="font-medium">About</dt>
            <dd className="text-hs-ink-2">{answer.ticket.about}</dd>
          </div>
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <dt className="font-medium">Settled by</dt>
            <dd className="text-hs-ink-2">
              {formatDateTime(answer.ticket.resolveDueAt, { withZoneName: true })}
            </dd>
          </div>
        </dl>
        <p className="text-[13px] leading-relaxed text-hs-muted">
          What you told us is with the person handling it and is not repeated here — this page can be
          opened by anybody holding the link, so it carries no details and no names.
        </p>
      </section>

      <Timeline steps={answer.steps} />

      {answer.ticket.outcome ? (
        <section aria-labelledby="decision" className="flex flex-col gap-3">
          <h2 id="decision" className="hs-display text-[22px] font-semibold leading-tight md:text-[28px]">
            What we decided
          </h2>
          <p className="rounded-hs-card border border-hs-line bg-hs-surface p-5 text-base leading-relaxed">
            {answer.ticket.outcome}
          </p>
          <p className="text-[14px] leading-relaxed text-hs-ink-2">
            If you disagree, you have {APPELLATE_WINDOW_DAYS} days to take it to the Grievance Appellate
            Committee.{" "}
            <Link
              href={href("/trust/grievance")}
              className="text-hs-accent-ink underline underline-offset-4"
            >
              The grievance page says how
            </Link>
            , and {OFFICER.name} will answer anything you send in the meantime.
          </p>
        </section>
      ) : null}

      <AddInformation reference={answer.ticket.reference} added={added} problem={problem} />
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
 * The three screens
 * ───────────────────────────────────────────────────────────────────────── */

/** Straight after the form was sent. The number, and where it lives. */
function JustFiled({ reference }: { reference: string }) {
  return (
    <section
      aria-labelledby="filed"
      className="rounded-hs-card border border-hs-accent bg-hs-accent-soft p-5 md:p-6"
    >
      <h2 id="filed" className="hs-display text-[20px] font-semibold leading-tight text-hs-accent-ink">
        We have it. Your reference is {reference}.
      </h2>
      <p className="mt-2 text-[15px] leading-relaxed">
        Keep that reference — this page is the whole of it, and no account is needed to come back to it.
        Save the link, or write the reference down.
      </p>
    </section>
  );
}

/** The one screen for every reason there is nothing to show. */
function NothingToShow() {
  return (
    <section aria-labelledby="nothing" className="flex flex-col gap-6">
      <h2 id="nothing" className="sr-only">
        Nothing to show
      </h2>
      <SpotScene
        variant="empty-results"
        title="We have nothing to show for that reference"
        body="Check it against the one on your acknowledgement — references look like HS-3F9A1C7B2D. If it still shows nothing, send it to the grievance desk and it will be found."
        action={{ label: "Go to the grievance desk", href: href("/trust/grievance") }}
      />
      <p className="text-[13px] leading-relaxed text-hs-muted">
        This page answers the same way for a reference that was mistyped, a reference that never existed
        and a reference belonging to somebody else. That is deliberate: it means nobody can work out which
        complaints exist by trying references.
      </p>
    </section>
  );
}

/** Our own trouble, said plainly. Never confused with "no such reference". */
function Unavailable() {
  return (
    <section aria-labelledby="unavailable" className="flex flex-col gap-4">
      <h2 id="unavailable" className="hs-display text-[22px] font-semibold leading-tight md:text-[28px]">
        We could not look that up just now
      </h2>
      <p className="text-base leading-relaxed text-hs-ink-2">
        This is our trouble, not yours, and it says nothing at all about your reference. Reload the page in
        a minute. Your complaint and its clock are unaffected.
      </p>
    </section>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
 * The timeline
 * ───────────────────────────────────────────────────────────────────────── */

function Timeline({ steps }: { steps: readonly TimelineStep[] }) {
  return (
    <section aria-labelledby="timeline" className="flex flex-col gap-5">
      <h2 id="timeline" className="hs-display text-[22px] font-semibold leading-tight md:text-[28px]">
        Where it has got to
      </h2>
      <ol className="flex flex-col">
        {steps.map((step) => (
          <li key={step.key} className="flex gap-4 border-t border-hs-line py-5">
            <span
              aria-hidden="true"
              className={
                step.state === "done"
                  ? "mt-1.5 size-3 shrink-0 rounded-hs-pill bg-hs-accent"
                  : step.state === "current"
                    ? "mt-1.5 size-3 shrink-0 rounded-hs-pill border-2 border-hs-accent"
                    : "mt-1.5 size-3 shrink-0 rounded-hs-pill border border-hs-line"
              }
            />
            <div className="flex flex-col gap-1">
              <p className="flex flex-wrap items-baseline gap-x-3">
                <span className="text-[16px] font-medium leading-snug">{step.title}</span>
                <span className="text-[13px] text-hs-muted">
                  {step.state === "done" && step.at
                    ? formatDateTime(step.at, { withZoneName: true })
                    : step.state === "done"
                      ? "Done"
                      : step.state === "current"
                        ? "Now"
                        : "Still to come"}
                </span>
              </p>
              <p className="text-[14px] leading-relaxed text-hs-ink-2">{step.body}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
 * Adding something later
 * ───────────────────────────────────────────────────────────────────────── */

function AddInformation({
  reference,
  added,
  problem,
}: {
  reference: string;
  added: boolean;
  problem: string;
}) {
  return (
    <section aria-labelledby="add" className="flex flex-col gap-4 border-t border-hs-line pt-8">
      <h2 id="add" className="hs-display text-[22px] font-semibold leading-tight md:text-[28px]">
        Anything to add?
      </h2>
      <p className="text-base leading-relaxed text-hs-ink-2">
        You can add to this complaint at any time, and it goes onto the same reference rather than starting
        a new one.
      </p>

      {added ? (
        <p
          role="status"
          className="rounded-hs-control border border-hs-accent bg-hs-accent-soft px-4 py-3 text-[14px] leading-relaxed text-hs-accent-ink"
        >
          Added to {reference}. Nothing else is needed from you.
        </p>
      ) : null}

      {problem ? (
        <p
          role="alert"
          className="rounded-hs-control border border-hs-danger bg-hs-danger-soft px-4 py-3 text-[14px] leading-relaxed text-hs-danger-ink"
        >
          We could not add that just now. Try again in a moment — nothing was lost.
        </p>
      ) : null}

      <form
        method="post"
        action={`/api/tickets/${encodeURIComponent(reference)}`}
        className="flex flex-col gap-4"
      >
        <div aria-hidden="true" className="sr-only">
          <label htmlFor="hs-company-website-note">Leave this empty</label>
          <input
            id="hs-company-website-note"
            type="text"
            name={HONEYPOT_FIELD}
            tabIndex={-1}
            autoComplete="off"
          />
        </div>

        <div className="flex flex-col gap-2">
          <label htmlFor="note-name" className="text-[14px] font-medium leading-snug">
            Your name
          </label>
          <input
            id="note-name"
            name="name"
            type="text"
            required
            maxLength={120}
            autoComplete="name"
            className="h-hs-tap w-full rounded-hs-control border border-hs-line bg-hs-surface px-4 text-[15px] text-hs-ink focus-visible:hs-focus-ring"
          />
        </div>

        <div className="flex flex-col gap-2">
          <label htmlFor="note-email" className="text-[14px] font-medium leading-snug">
            Your email
          </label>
          <input
            id="note-email"
            name="email"
            type="email"
            required
            maxLength={320}
            autoComplete="email"
            className="h-hs-tap w-full rounded-hs-control border border-hs-line bg-hs-surface px-4 text-[15px] text-hs-ink focus-visible:hs-focus-ring"
          />
        </div>

        <div className="flex flex-col gap-2">
          <label htmlFor="note-body" className="text-[14px] font-medium leading-snug">
            What else should we know?
          </label>
          <textarea
            id="note-body"
            name="body"
            rows={5}
            required
            maxLength={5000}
            className="w-full rounded-hs-control border border-hs-line bg-hs-surface p-4 text-[15px] leading-relaxed text-hs-ink focus-visible:hs-focus-ring"
          />
        </div>

        <button
          type="submit"
          className="inline-flex h-hs-tap items-center justify-center self-start rounded-hs-control bg-hs-accent-soft px-6 text-[15px] font-medium text-hs-accent-ink transition-[transform,box-shadow,filter] hs-dur-fast ease-hs-out hover:-translate-y-px hover:brightness-[1.04] hover:shadow-hs-lift focus-visible:hs-focus-ring active:translate-y-px motion-reduce:transition-none motion-reduce:hover:translate-y-0"
        >
          Add this to {reference}
        </button>
      </form>
    </section>
  );
}
