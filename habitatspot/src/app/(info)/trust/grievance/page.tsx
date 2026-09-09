import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { DefaultAvatar } from "@/components/visuals/svg/DefaultAvatars";
import { LEGAL_ENTITY } from "@/content/legal/entity";
import { href } from "@/lib/href";
import {
  APPELLATE_WINDOW_DAYS,
  CONSUMER_COMPLAINT_CLOCK,
  IMPERSONATION_CLOCK,
  LAWFUL_ORDER_CLOCK,
  STANDARD_CLOCK,
  URGENT_CLOCK,
  hoursInWords,
} from "@/server/tickets/clocks";
import { GRIEVANCE_CATEGORIES, OFFICER } from "@/server/tickets/grievance";
import { HONEYPOT_FIELD } from "@/server/tickets/honeypot";
import { pageMetadata } from "@/server/seo";

import { TrustNav } from "../_nav";

/**
 * The grievance desk.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * This page is a legal obligation before it is a design. Indian law wants a
 * named human being, their role, a published address, a stated clock, and a
 * route onwards to the Grievance Appellate Committee if we get it wrong. All of
 * that has to be readable by somebody with no account, and it is: this page
 * reads no session, no cookie and no database, and its form is a plain form
 * that works with scripting switched off.
 *
 * Where the facts come from: the officer's name is in
 * `src/content/legal/entity.ts`, which is the one place a fact only the founder
 * can supply is allowed to live. A fact that is still missing is `null` there,
 * and this page says plainly that it is missing and what to do meanwhile —
 * rather than printing a blank line and hoping nobody looks.
 * ─────────────────────────────────────────────────────────────────────────────
 */
// See the note on /trust: one builder writes the canonical and the rest.
export const metadata: Metadata = pageMetadata({
  title: "Grievance officer and complaints",
  description:
    "The named officer who answers complaints about HabitatSpot, the clocks we hold ourselves to, and how to take a decision further if we get it wrong.",
  path: "/trust/grievance",
});

/** What went wrong last time, when the browser has come back with `?problem=`. */
const PROBLEMS: Record<string, string> = {
  "not-understood": "Choose what your complaint is about, and fill in all three fields.",
  "could-not-save":
    "We could not record that just now. Nothing was lost — send it again in a moment.",
  limit: "That is a lot of complaints in a minute. Try again shortly.",
  origin: "That did not come from this page. Fill the form in here and send it again.",
};

export default function Page(props: PageProps<"/trust/grievance">) {
  return (
    <article className="flex max-w-hs-prose flex-col gap-hs-section">
      <header className="flex flex-col gap-5">
        <p className="text-xs font-medium uppercase tracking-[0.08em] text-hs-accent-ink">
          Trust and safety
        </p>
        <h1 className="hs-display text-[30px] font-semibold leading-[1.08] text-balance md:text-[44px]">
          Complaints, and the person who answers them
        </h1>
        <p className="text-lg leading-relaxed text-hs-ink-2 md:text-xl">
          This is the desk for a complaint about <em>us</em> — a decision we made, a report we did not act
          on, or something about your own information. Something wrong with a listing, a job or a message
          goes to{" "}
          <Link href={href("/trust/report")} className="text-hs-accent-ink underline underline-offset-4">
            the report form
          </Link>{" "}
          instead, which is faster.
        </p>
        <TrustNav current="grievance" />
      </header>

      {/* ── 1 · The officer ─────────────────────────────────────────────── */}
      <section aria-labelledby="officer" className="flex flex-col gap-5">
        <h2 id="officer" className="hs-display text-[22px] font-semibold leading-tight md:text-[28px]">
          Your Grievance Officer
        </h2>
        <div className="flex items-start gap-5 rounded-hs-card border border-hs-line bg-hs-surface p-5 md:p-6">
          <DefaultAvatar seed={OFFICER.name} size={64} label={`${OFFICER.name}, ${OFFICER.role}`} />
          <div className="flex flex-col gap-3">
            <div>
              <p className="hs-display text-[20px] font-semibold leading-tight">{OFFICER.name}</p>
              <p className="text-[15px] leading-snug text-hs-ink-2">{OFFICER.role}</p>
            </div>

            <dl className="flex flex-col gap-2 text-[14px] leading-relaxed">
              <div className="flex flex-col gap-0.5">
                <dt className="font-medium">Address for complaints</dt>
                <dd className="text-hs-ink-2">
                  {OFFICER.postalAddress ? (
                    OFFICER.postalAddress.map((line) => <span key={line} className="block">{line}</span>)
                  ) : (
                    <>
                      The company registration is being completed, so there is no postal address to publish
                      yet. Until there is, the form below is the address of record: every complaint sent
                      through it gets a reference, a clock and a page you can follow it on, and it reaches
                      the officer named above directly.
                    </>
                  )}
                </dd>
              </div>

              {OFFICER.email ? (
                <div className="flex flex-col gap-0.5">
                  <dt className="font-medium">Email</dt>
                  <dd className="text-hs-ink-2">{OFFICER.email}</dd>
                </div>
              ) : null}

              <div className="flex flex-col gap-0.5">
                <dt className="font-medium">What the officer does</dt>
                <dd className="text-hs-ink-2">
                  Reads every complaint, decides it, and writes the decision in plain words — including
                  when the decision is that we did nothing, and why.
                </dd>
              </div>
            </dl>
          </div>
        </div>
        <p className="text-[14px] leading-relaxed text-hs-muted">
          A named person, not a department. The law asks for the name; the ticket system does the work, so
          nothing depends on one inbox being read.
        </p>
      </section>

      {/* ── 2 · The form ────────────────────────────────────────────────── */}
      <section aria-labelledby="complain" className="flex flex-col gap-6">
        <div className="flex flex-col gap-3">
          <h2 id="complain" className="hs-display text-[22px] font-semibold leading-tight md:text-[28px]">
            Make a complaint
          </h2>
          <p className="text-base leading-relaxed text-hs-ink-2">
            No account needed. Tell us what it is about, and give us a way to answer you — a complaint
            nobody can reply to is not much use to either of us. You get a reference the same second.
          </p>
        </div>

        <Suspense fallback={<FormSkeleton />}>
          <GrievanceForm searchParams={props.searchParams} />
        </Suspense>
      </section>

      {/* ── 3 · The clocks ──────────────────────────────────────────────── */}
      <section aria-labelledby="clocks" className="flex flex-col gap-5">
        <h2 id="clocks" className="hs-display text-[22px] font-semibold leading-tight md:text-[28px]">
          The clocks we hold ourselves to
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-start text-sm">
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
                    <span className="mt-1 block text-[13px] text-hs-muted">{clock.why}</span>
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
        <p className="text-[14px] leading-relaxed text-hs-ink-2">
          The law allows twenty-four hours to acknowledge a complaint. We do it in the same second, because
          the reference is issued the moment the form is sent — and the clock we then have to keep is
          printed on your own tracker page, so you can see whether we kept it.
        </p>
      </section>

      {/* ── 4 · The appellate committee ─────────────────────────────────── */}
      <section aria-labelledby="appeal" className="flex flex-col gap-4">
        <h2 id="appeal" className="hs-display text-[22px] font-semibold leading-tight md:text-[28px]">
          If you disagree with our decision
        </h2>
        <p className="text-base leading-relaxed">
          You may take it to the <strong>Grievance Appellate Committee</strong>, set up under India&rsquo;s
          Information Technology (Intermediary Guidelines and Digital Media Ethics Code) Rules. It is
          independent of us, it costs nothing, and it can overrule what we decided.
        </p>
        <ul className="flex flex-col gap-2 text-base leading-relaxed text-hs-ink-2">
          <li>
            You have <strong>{APPELLATE_WINDOW_DAYS} days</strong> from our decision to appeal to it.
          </li>
          <li>
            Appeals are filed online at{" "}
            <a
              href="https://gac.gov.in"
              rel="noopener noreferrer"
              className="text-hs-accent-ink underline underline-offset-4"
            >
              gac.gov.in
            </a>
            . Keep your reference — it is what the committee will ask us about.
          </li>
          <li>
            Nothing here takes away your right to go to a court or to any other authority instead.
          </li>
        </ul>
      </section>

      {/* ── 5 · Consumer complaints ─────────────────────────────────────── */}
      <section aria-labelledby="consumer" className="flex flex-col gap-4">
        <h2 id="consumer" className="hs-display text-[22px] font-semibold leading-tight md:text-[28px]">
          Consumer complaints
        </h2>
        <p className="text-base leading-relaxed">
          The consumer protection rules give an online marketplace{" "}
          {hoursInWords(CONSUMER_COMPLAINT_CLOCK.acknowledgeHours)} to acknowledge a consumer complaint and{" "}
          {hoursInWords(CONSUMER_COMPLAINT_CLOCK.resolveHours)} to settle it. Our own clocks above are
          shorter than both, and they are the ones we keep.
        </p>
        <dl className="flex flex-col gap-3 rounded-hs-card border border-hs-line bg-hs-surface p-5 text-[14px] leading-relaxed">
          <div className="flex flex-col gap-0.5">
            <dt className="font-medium">The company</dt>
            <dd className="text-hs-ink-2">
              {LEGAL_ENTITY.registeredName ?? (
                <>
                  HabitatSpot, operated by the founder personally while the company registration is
                  completed. The registered name and number are printed here the day they are issued.
                </>
              )}
              {LEGAL_ENTITY.registrationNumber ? ` · ${LEGAL_ENTITY.registrationNumber}` : null}
            </dd>
          </div>
          <div className="flex flex-col gap-0.5">
            <dt className="font-medium">Registered address</dt>
            <dd className="text-hs-ink-2">
              {LEGAL_ENTITY.registeredAddress ? (
                LEGAL_ENTITY.registeredAddress.map((line) => (
                  <span key={line} className="block">
                    {line}
                  </span>
                ))
              ) : (
                <>Published here as soon as the registration is issued.</>
              )}
            </dd>
          </div>
          <div className="flex flex-col gap-0.5">
            <dt className="font-medium">How to reach us today</dt>
            <dd className="text-hs-ink-2">
              The form on this page. It is not a contact form that disappears into an inbox: it writes a
              numbered complaint with a clock on it, and the clock is visible to you as well as to us.
            </dd>
          </div>
        </dl>
      </section>

      {/* ── 6 · The escalation promise ──────────────────────────────────── */}
      <section aria-labelledby="escalation" className="flex flex-col gap-4">
        <h2 id="escalation" className="hs-display text-[22px] font-semibold leading-tight md:text-[28px]">
          What happens if we go quiet
        </h2>
        <p className="text-base leading-relaxed">
          Nothing sits unread. Anything still open when its clock runs out is pushed to{" "}
          {OFFICER.name}&rsquo;s own phone with the decision reduced to one tap, and anything unreviewed
          after twenty-four hours resolves by the rule it falls under rather than waiting for somebody to
          notice. A lawful order from a court or a government department has a second named person holding
          a signed link, so it never waits on one phone{OFFICER.backup ? ` — ${OFFICER.backup}` : ""}.
        </p>
        <p className="text-[14px] leading-relaxed text-hs-muted">
          This is a small company. The honest version of that is not a promise of a large support team; it
          is a promise that the queue is short, the clocks are real, and the person answering is named on
          this page.
        </p>
      </section>
    </article>
  );
}

/** A shape the height of the form, so nothing on the page jumps. */
function FormSkeleton() {
  return (
    <div aria-hidden="true" className="flex flex-col gap-4">
      {[0, 1, 2].map((row) => (
        <div key={row} className="h-16 rounded-hs-control bg-hs-skeleton" />
      ))}
      <div className="h-32 rounded-hs-control bg-hs-skeleton" />
    </div>
  );
}

type Search = Record<string, string | string[] | undefined>;

/** One value out of the address bar, whichever way the browser sent it. */
function one(search: Search, name: string): string {
  const value = search[name];
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

async function GrievanceForm({ searchParams }: { searchParams: Promise<Search> }) {
  const search = await searchParams;
  const problem = PROBLEMS[one(search, "problem")];
  const chosen = one(search, "category");

  return (
    <form method="post" action="/api/tickets/grievance" className="flex flex-col gap-8">
      {/* Hidden from people, left alone by them. Anything in it is a script. */}
      <div aria-hidden="true" className="sr-only">
        <label htmlFor="hs-company-website-grievance">Leave this empty</label>
        <input
          id="hs-company-website-grievance"
          type="text"
          name={HONEYPOT_FIELD}
          tabIndex={-1}
          autoComplete="off"
        />
      </div>

      {problem ? (
        <p
          role="alert"
          className="rounded-hs-control border border-hs-danger bg-hs-danger-soft px-4 py-3 text-[14px] leading-relaxed text-hs-danger-ink"
        >
          {problem}
        </p>
      ) : null}

      <fieldset className="flex flex-col gap-3">
        <legend className="hs-display pb-1 text-[18px] font-semibold leading-tight">
          What is your complaint about?
        </legend>
        {GRIEVANCE_CATEGORIES.map((category) => (
          <label
            key={category.value}
            className="flex cursor-pointer items-start gap-4 rounded-hs-control border border-hs-line bg-hs-surface p-4 transition-[border-color,background-color] hs-dur-fast ease-hs-out hover:border-hs-accent has-[:checked]:border-hs-accent has-[:checked]:bg-hs-accent-soft has-[:focus-visible]:hs-focus-ring motion-reduce:transition-none"
          >
            <input
              type="radio"
              name="category"
              value={category.value}
              required
              defaultChecked={chosen === category.value}
              className="mt-0.5 size-5 shrink-0 accent-hs-accent"
            />
            <span className="flex flex-col gap-1">
              <span className="text-[15px] font-medium leading-snug">{category.label}</span>
              <span className="text-[13px] leading-relaxed text-hs-ink-2">{category.help}</span>
            </span>
          </label>
        ))}
      </fieldset>

      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-2">
          <label htmlFor="grievance-name" className="text-[14px] font-medium leading-snug">
            Your name
          </label>
          <input
            id="grievance-name"
            name="name"
            type="text"
            required
            maxLength={120}
            autoComplete="name"
            className="h-hs-tap w-full rounded-hs-control border border-hs-line bg-hs-surface px-4 text-[15px] text-hs-ink focus-visible:hs-focus-ring"
          />
        </div>

        <div className="flex flex-col gap-2">
          <label htmlFor="grievance-email" className="text-[14px] font-medium leading-snug">
            Your email
          </label>
          <input
            id="grievance-email"
            name="email"
            type="email"
            required
            maxLength={320}
            autoComplete="email"
            aria-describedby="grievance-email-help"
            className="h-hs-tap w-full rounded-hs-control border border-hs-line bg-hs-surface px-4 text-[15px] text-hs-ink focus-visible:hs-focus-ring"
          />
          <p id="grievance-email-help" className="text-[13px] leading-relaxed text-hs-muted">
            Kept with the complaint, because we have to be able to answer it. It is used for this complaint
            and nothing else, and it goes when the complaint is erased.
          </p>
        </div>

        <div className="flex flex-col gap-2">
          <label htmlFor="grievance-body" className="text-[14px] font-medium leading-snug">
            What happened?
          </label>
          <textarea
            id="grievance-body"
            name="body"
            rows={7}
            required
            maxLength={5000}
            aria-describedby="grievance-body-help"
            className="w-full rounded-hs-control border border-hs-line bg-hs-surface p-4 text-[15px] leading-relaxed text-hs-ink focus-visible:hs-focus-ring"
          />
          <p id="grievance-body-help" className="text-[13px] leading-relaxed text-hs-muted">
            Dates, and any reference you already have, help most. What you write is read by the officer and
            by nobody else — it is never counted, measured or sent to any outside company.
          </p>
        </div>
      </div>

      <button
        type="submit"
        className="inline-flex h-hs-tap items-center justify-center self-start rounded-hs-control bg-hs-accent px-6 text-[15px] font-medium text-hs-on-accent shadow-hs-rest transition-[transform,box-shadow,filter] hs-dur-fast ease-hs-out hover:-translate-y-px hover:brightness-[1.06] hover:shadow-hs-lift focus-visible:hs-focus-ring active:translate-y-px motion-reduce:transition-none motion-reduce:hover:translate-y-0"
      >
        Send this complaint
      </button>
    </form>
  );
}
