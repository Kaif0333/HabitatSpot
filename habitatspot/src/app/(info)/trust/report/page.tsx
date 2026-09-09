import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { href } from "@/lib/href";
import { HONEYPOT_FIELD } from "@/server/tickets/honeypot";
import {
  REPORT_SUBJECT_SPECS,
  isReportSubject,
  reportSubjectSpec,
  type ReportSubject,
} from "@/server/tickets/reasons";
import { STANDARD_CLOCK, URGENT_CLOCK, hoursInWords } from "@/server/tickets/clocks";
import { privatePageMetadata } from "@/server/seo";

import { BotCheck } from "../_bot-check";
import { TrustNav } from "../_nav";

/**
 * Reporting something.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * Three decisions worth knowing about this page.
 *
 *  1. **It works with nobody signed in, and with scripting switched off.** It
 *     is a plain form that posts to `/api/tickets/report`, so a person on a
 *     borrowed phone with everything blocked still gets a ticket number. A
 *     report is the one thing on this site that must never depend on anything.
 *  2. **Reasons are picked, never typed.** The list a person sees depends on
 *     what they are reporting, and the server checks the reason against that
 *     list a second time. The database has the same list written into it, so a
 *     made-up reason cannot be stored even by somebody posting straight to the
 *     server.
 *  3. **It asks in two steps, using the address bar rather than scripting.**
 *     Choosing what you are reporting reloads the page with `?subject=…` on the
 *     end, and only then does the right list of reasons appear. That is what
 *     lets the whole thing work without a line of scripting, and it means the
 *     Report control on a listing can link straight to the second step with the
 *     listing already filled in.
 * ─────────────────────────────────────────────────────────────────────────────
 */
// A form, not a page to be listed. `privatePageMetadata` writes the same
// "do not list this" line that robots.txt writes from the same one list, and
// it keeps "follow" on so the links out of here are still worth something.
export const metadata: Metadata = privatePageMetadata({
  title: "Report a listing, job or message",
  description:
    "Report a listing, a job advert, a message or a person. No account needed, and you get a reference the same second.",
  path: "/trust/report",
});

/** What went wrong last time, when the browser has come back with `?problem=`. */
const PROBLEMS: Record<string, string> = {
  target:
    "We could not tell which listing that was. Paste the whole web address from the address bar, or use the Report control on the item itself.",
  "not-understood": "Choose what you are reporting and one of the reasons listed.",
  "bot-check-failed": "That check did not pass. Reload this page and send it again.",
  "could-not-save":
    "We could not record that just now. Nothing was lost — send it again in a moment.",
  limit:
    "You have already reported this, and we are looking at it. There is no need to send it twice.",
  origin: "That did not come from this page. Fill the form in here and send it again.",
};

export default function Page(props: PageProps<"/trust/report">) {
  return (
    <article className="flex max-w-hs-prose flex-col gap-10">
      <header className="flex flex-col gap-5">
        <p className="text-xs font-medium uppercase tracking-[0.08em] text-hs-accent-ink">
          Trust and safety
        </p>
        <h1 className="hs-display text-[30px] font-semibold leading-[1.08] text-balance md:text-[44px]">
          Report a listing, a job or a person
        </h1>
        <p className="text-lg leading-relaxed text-hs-ink-2 md:text-xl">
          You do not need an account. Tell us what is wrong and you get a reference the same second, with a
          page you can follow it on. A report from a signed-in account carries more weight, but a report
          from a stranger is still read.
        </p>
        <TrustNav current="report" />
      </header>

      {/* The two steps read the address bar, which is runtime information, so
          they stream in under the heading rather than holding the page up. */}
      <Suspense fallback={<FormSkeleton />}>
        <ReportSteps searchParams={props.searchParams} />
      </Suspense>
    </article>
  );
}

/** A shape the exact height of the form, so nothing on the page jumps. */
function FormSkeleton() {
  return (
    <div aria-hidden="true" className="flex flex-col gap-4">
      {[0, 1, 2, 3].map((row) => (
        <div key={row} className="h-16 rounded-hs-control bg-hs-skeleton" />
      ))}
    </div>
  );
}

type Search = Record<string, string | string[] | undefined>;

/** One value out of the address bar, whichever way the browser sent it. */
function one(search: Search, name: string): string {
  const value = search[name];
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

async function ReportSteps({ searchParams }: { searchParams: Promise<Search> }) {
  const search = await searchParams;
  const subject = one(search, "subject");
  const problem = PROBLEMS[one(search, "problem")];

  return isReportSubject(subject) ? (
    <ReportForm
      subject={subject}
      target={one(search, "target")}
      category={one(search, "category")}
      problem={problem}
    />
  ) : (
    <ChooseSubject problem={problem} target={one(search, "target")} />
  );
}

/** The sentence at the top of the form when something went wrong. */
function Problem({ problem }: { problem: string | undefined }) {
  if (!problem) return null;
  return (
    <p
      role="alert"
      className="rounded-hs-control border border-hs-danger bg-hs-danger-soft px-4 py-3 text-[14px] leading-relaxed text-hs-danger-ink"
    >
      {problem}
    </p>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
 * Step one — what are you reporting
 * ───────────────────────────────────────────────────────────────────────── */

function ChooseSubject({
  problem,
  target,
}: {
  problem: string | undefined;
  /** Carried through from the Report control on the item, so it is not lost. */
  target: string;
}) {
  return (
    <section aria-labelledby="what" className="flex flex-col gap-6">
      <Problem problem={problem} />
      <h2 id="what" className="hs-display text-[22px] font-semibold leading-tight md:text-[28px]">
        What are you reporting?
      </h2>

      {/* A plain read: choosing sends the browser back here with the answer in
          the address, which is what makes step two work with no scripting. */}
      <form method="get" action={href("/trust/report")} className="flex flex-col gap-4">
        {/* Somebody who arrived from the Report control on a listing already
            told us which one. Carrying it across this step means they are not
            asked to paste an address they never had to look at. */}
        {target ? <input type="hidden" name="target" value={target} /> : null}
        <fieldset className="flex flex-col gap-3">
          <legend className="sr-only">What are you reporting?</legend>
          {REPORT_SUBJECT_SPECS.map((spec, index) => (
            <label
              key={spec.subject}
              className="flex cursor-pointer items-start gap-4 rounded-hs-card border border-hs-line bg-hs-surface p-5 transition-[border-color,background-color] hs-dur-fast ease-hs-out hover:border-hs-accent has-[:checked]:border-hs-accent has-[:checked]:bg-hs-accent-soft has-[:focus-visible]:hs-focus-ring motion-reduce:transition-none"
            >
              <input
                type="radio"
                name="subject"
                value={spec.subject}
                defaultChecked={index === 0}
                className="mt-1 size-5 shrink-0 accent-hs-accent"
              />
              <span className="flex flex-col gap-1">
                <span className="text-[16px] font-medium leading-snug">{spec.label}</span>
                <span className="text-[14px] leading-relaxed text-hs-ink-2">{spec.help}</span>
              </span>
            </label>
          ))}
        </fieldset>

        <button
          type="submit"
          className="inline-flex h-hs-tap items-center justify-center self-start rounded-hs-control bg-hs-accent px-6 text-[15px] font-medium text-hs-on-accent shadow-hs-rest transition-[transform,box-shadow,filter] hs-dur-fast ease-hs-out hover:-translate-y-px hover:brightness-[1.06] hover:shadow-hs-lift focus-visible:hs-focus-ring active:translate-y-px motion-reduce:transition-none motion-reduce:hover:translate-y-0"
        >
          Carry on
        </button>
      </form>

      <p className="text-[14px] leading-relaxed text-hs-ink-2">
        Reporting something that is not one of those four — a decision we made, your personal information,
        or anything about HabitatSpot itself?{" "}
        <Link
          href={href("/trust/grievance")}
          className="text-hs-accent-ink underline underline-offset-4"
        >
          The grievance desk takes that
        </Link>
        , and it is answered by a named person.
      </p>
    </section>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
 * Step two — the report itself
 * ───────────────────────────────────────────────────────────────────────── */

function ReportForm({
  subject,
  target,
  category,
  problem,
}: {
  subject: ReportSubject;
  target: string;
  category: string;
  problem: string | undefined;
}) {
  const spec = reportSubjectSpec(subject);
  const known = target.trim().length > 0;

  return (
    <form
      method="post"
      action="/api/tickets/report"
      className="flex flex-col gap-8"
    >
      <input type="hidden" name="subject" value={spec.subject} />
      {/* Not a real field. It is hidden from people and left alone by them, so
          anything in it means the sender filled in everything it could find. */}
      <div aria-hidden="true" className="sr-only">
        <label htmlFor="hs-company-website">Leave this empty</label>
        <input
          id="hs-company-website"
          type="text"
          name={HONEYPOT_FIELD}
          tabIndex={-1}
          autoComplete="off"
        />
      </div>

      <Problem problem={problem} />

      <section aria-labelledby="what" className="flex flex-col gap-3">
        <h2 id="what" className="hs-display text-[22px] font-semibold leading-tight md:text-[28px]">
          You are reporting {spec.label.toLowerCase()}
        </h2>
        <p className="text-[14px] leading-relaxed text-hs-ink-2">
          <Link href={href("/trust/report")} className="text-hs-accent-ink underline underline-offset-4">
            Choose something else
          </Link>{" "}
          if that is not right.
        </p>
      </section>

      {/* ── Which one ─────────────────────────────────────────────────── */}
      <section aria-labelledby="which" className="flex flex-col gap-3">
        <h2 id="which" className="hs-display text-[18px] font-semibold leading-tight">
          Which {spec.itemNoun}?
        </h2>
        {known ? (
          <>
            <input type="hidden" name="target" value={target} />
            <p className="rounded-hs-control border border-hs-line bg-hs-surface px-4 py-3 text-[14px] leading-relaxed text-hs-ink-2">
              Filled in from the {spec.itemNoun} you came from. You do not need to do anything here.
            </p>
          </>
        ) : (
          <>
            <label htmlFor="target" className="text-[14px] font-medium leading-snug">
              The web address of the {spec.itemNoun}
            </label>
            <input
              id="target"
              name="target"
              type="text"
              required
              inputMode="url"
              autoComplete="off"
              spellCheck={false}
              placeholder="Paste the whole address from your browser"
              className="h-hs-tap w-full rounded-hs-control border border-hs-line bg-hs-surface px-4 text-[15px] text-hs-ink placeholder:text-hs-muted focus-visible:hs-focus-ring"
            />
            <p className="text-[13px] leading-relaxed text-hs-muted">
              The quickest way is the Report control on the {spec.itemNoun} itself, which fills this in for
              you.
            </p>
          </>
        )}
      </section>

      {/* ── The reason ────────────────────────────────────────────────── */}
      <fieldset className="flex flex-col gap-4">
        <legend className="hs-display pb-1 text-[18px] font-semibold leading-tight">
          What is wrong?
        </legend>
        <div className="flex flex-col gap-2">
          {spec.reasons.map((reason) => (
            <label
              key={reason.category}
              className="flex cursor-pointer items-start gap-4 rounded-hs-control border border-hs-line bg-hs-surface p-4 transition-[border-color,background-color] hs-dur-fast ease-hs-out hover:border-hs-accent has-[:checked]:border-hs-accent has-[:checked]:bg-hs-accent-soft has-[:focus-visible]:hs-focus-ring motion-reduce:transition-none"
            >
              <input
                type="radio"
                name="category"
                value={reason.category}
                required
                defaultChecked={category === reason.category}
                className="mt-0.5 size-5 shrink-0 accent-hs-accent"
              />
              <span className="flex flex-col gap-1">
                <span className="text-[15px] font-medium leading-snug">{reason.label}</span>
                <span className="text-[13px] leading-relaxed text-hs-ink-2">{reason.help}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      {/* ── Their own words ───────────────────────────────────────────── */}
      <section aria-labelledby="detail" className="flex flex-col gap-3">
        <h2 id="detail" className="hs-display text-[18px] font-semibold leading-tight">
          Anything else we should know?
        </h2>
        <label htmlFor="detail-text" className="text-[14px] font-medium leading-snug">
          In your own words <span className="font-normal text-hs-muted">— you can leave this empty</span>
        </label>
        <textarea
          id="detail-text"
          name="detail"
          rows={5}
          maxLength={2000}
          className="w-full rounded-hs-control border border-hs-line bg-hs-surface p-4 text-[15px] leading-relaxed text-hs-ink placeholder:text-hs-muted focus-visible:hs-focus-ring"
          placeholder="What happened, and when."
        />
        <p className="text-[13px] leading-relaxed text-hs-muted">
          What you write here is read by the person handling the report and by nobody else. It is never
          counted, never measured and never sent to any outside company. Please do not put your phone
          number or anybody else&rsquo;s in it — we do not need one.
        </p>
      </section>

      {/* ── Where the reference goes ──────────────────────────────────── */}
      <section aria-labelledby="email" className="flex flex-col gap-3">
        <h2 id="email" className="hs-display text-[18px] font-semibold leading-tight">
          Would you like the reference by email?
        </h2>
        <label htmlFor="email-address" className="text-[14px] font-medium leading-snug">
          Your email <span className="font-normal text-hs-muted">— you can leave this empty</span>
        </label>
        <input
          id="email-address"
          name="email"
          type="email"
          autoComplete="email"
          className="h-hs-tap w-full rounded-hs-control border border-hs-line bg-hs-surface px-4 text-[15px] text-hs-ink placeholder:text-hs-muted focus-visible:hs-focus-ring"
        />
        <p className="text-[13px] leading-relaxed text-hs-muted">
          We use it once, to send you the reference, and then it is gone — a report does not keep an
          address. Your reference appears on the screen either way, and it is all you need to follow the
          report.
        </p>
      </section>

      <BotCheck />

      <div className="flex flex-col gap-4 border-t border-hs-line pt-6">
        <button
          type="submit"
          className="inline-flex h-hs-tap items-center justify-center self-start rounded-hs-control bg-hs-accent px-6 text-[15px] font-medium text-hs-on-accent shadow-hs-rest transition-[transform,box-shadow,filter] hs-dur-fast ease-hs-out hover:-translate-y-px hover:brightness-[1.06] hover:shadow-hs-lift focus-visible:hs-focus-ring active:translate-y-px motion-reduce:transition-none motion-reduce:hover:translate-y-0"
        >
          Send this report
        </button>
        <div className="flex flex-col gap-2 text-[14px] leading-relaxed text-hs-ink-2">
          <p className="font-medium text-hs-ink">What happens next</p>
          <p>
            Your reference appears immediately, on a page that shows where the report has got to. We
            acknowledge every report within {hoursInWords(STANDARD_CLOCK.acknowledgeHours)} — in practice
            the same second — and settle it within{" "}
            {hoursInWords(STANDARD_CLOCK.resolveHours)}. A report that somebody is under 18, or that the
            content is unlawful, is held straight away and settled within{" "}
            {hoursInWords(URGENT_CLOCK.resolveHours)}.
          </p>
        </div>
      </div>
    </form>
  );
}
