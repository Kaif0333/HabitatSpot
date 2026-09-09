import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { entityFact } from "@/content/legal";
import { href } from "@/lib/href";
import { STANDARD_CLOCK, hoursInWords } from "@/server/tickets/clocks";
import { HONEYPOT_FIELD } from "@/server/tickets/honeypot";
import { pageMetadata } from "@/server/seo";

import { BotCheck } from "../trust/_bot-check";
import { CONTACT_SUBJECTS } from "./_subjects";

/**
 * Contact us.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * Four decisions worth knowing about this page.
 *
 *  1. **A message here is a ticket, not an email.** It goes through the same
 *     desk as a report and a grievance — the same reference, the same clock,
 *     the same page to follow it on — so nothing can quietly sit unread in an
 *     inbox. There is no second, softer intake behind this form.
 *  2. **It works with nobody signed in, and with scripting switched off.** It
 *     is a plain form that posts to `/api/tickets/contact`, the same way the
 *     report and grievance forms post to theirs.
 *  3. **What it is about is picked, never typed.** Six fixed reasons, listed in
 *     `_subjects.ts`, which the server checks a second time.
 *  4. **The doors are split honestly.** An ordinary question belongs here. A
 *     safety problem, an advert that is not what it says, or a decision we made
 *     about your account belongs on the report form or with the grievance
 *     officer, because those two run on legal clocks and this one does not.
 * ─────────────────────────────────────────────────────────────────────────────
 */
export const metadata: Metadata = pageMetadata({
  title: "Contact HabitatSpot",
  description:
    "Write to us and get a reference number the same second. No account needed. Safety problems and complaints have their own faster routes, both linked from here.",
  path: "/contact",
});

/** What went wrong last time, when the browser has come back with `?problem=`. */
const PROBLEMS: Record<string, string> = {
  "not-understood": "Choose what your message is about, and fill in your name, your email and the message itself.",
  "bot-check-failed": "That check did not pass. Reload this page and send it again.",
  "could-not-save":
    "We could not record that just now. Nothing was lost — send it again in a moment.",
  limit: "That is a lot of messages in a short time. Wait a few minutes and send it again.",
  origin: "That did not come from this page. Fill the form in here and send it again.",
};

export default function Page(props: PageProps<"/contact">) {
  const supportEmail = entityFact("supportEmail");

  return (
    <article className="flex max-w-hs-prose flex-col gap-hs-section">
      {/* ── 1 · What this is ────────────────────────────────────────────── */}
      <header className="flex flex-col gap-5">
        <p className="text-xs leading-[1.3] font-medium tracking-[0.08em] text-hs-accent-ink uppercase">
          Contact
        </p>
        <h1 className="hs-display text-[30px] leading-[1.08] font-semibold tracking-[-0.015em] text-balance text-hs-ink md:text-[44px]">
          Write to us, and keep the number
        </h1>
        <p className="text-lg leading-[1.5] text-hs-ink-2 md:text-xl">
          Every message sent from this page opens a numbered ticket. The number appears on your
          screen the same second, with a page you can follow it on, so nothing depends on an email
          arriving or on somebody remembering to reply. You do not need an account.
        </p>
      </header>

      {/* ── 2 · Which door ──────────────────────────────────────────────── */}
      <section aria-labelledby="doors" className="flex flex-col gap-5">
        <h2
          id="doors"
          className="hs-display text-[22px] leading-tight font-semibold text-hs-ink md:text-[28px]"
        >
          Two faster routes, if one of them is yours
        </h2>
        <ul className="flex flex-col gap-4">
          <li className="flex flex-col gap-1.5 border-t border-hs-line pt-4">
            <p className="text-[15px] leading-snug font-medium text-hs-ink">
              Somebody is asking you for money, an advert is not what it says, or a person is
              behaving badly
            </p>
            <p className="text-[15px] leading-[1.6] text-hs-ink-2">
              <Link
                href={href("/trust/report")}
                className="text-hs-accent-ink underline underline-offset-4"
              >
                Use the report form
              </Link>
              . The reason is picked from a list, it takes about twenty seconds, and an unlawful or
              under-18 report is held straight away rather than queued.
            </p>
          </li>
          <li className="flex flex-col gap-1.5 border-t border-hs-line pt-4">
            <p className="text-[15px] leading-snug font-medium text-hs-ink">
              You disagree with a decision we made, or you want your personal information
            </p>
            <p className="text-[15px] leading-[1.6] text-hs-ink-2">
              <Link
                href={href("/trust/grievance")}
                className="text-hs-accent-ink underline underline-offset-4"
              >
                Write to the grievance officer
              </Link>
              . It is answered by a named person, on the clocks printed on that page, and the reply
              is on the record.
            </p>
          </li>
        </ul>
        <p className="text-[15px] leading-[1.6] text-hs-ink-2">
          Everything else — a question, a listing you cannot edit, an invoice, a press enquiry, an
          offer to work together — belongs in the form below. If you are not sure, send it here
          anyway; we move it and tell you we have.
        </p>
      </section>

      {/* ── 3 · The form ────────────────────────────────────────────────── */}
      {/* The "something went wrong last time" line reads the address bar, which
          is runtime information, so the form streams in under the heading
          rather than holding the page up. */}
      <Suspense fallback={<FormSkeleton />}>
        <ContactForm searchParams={props.searchParams} />
      </Suspense>

      {/* ── 4 · What happens next ───────────────────────────────────────── */}
      <section aria-labelledby="next" className="flex flex-col gap-4">
        <h2
          id="next"
          className="hs-display text-[22px] leading-tight font-semibold text-hs-ink md:text-[28px]"
        >
          What happens after you press send
        </h2>
        <ol className="flex flex-col gap-4">
          {[
            "Your reference appears on the screen at once, on a page that shows where the message has got to. Keep it — it is all you need, and it works without an account.",
            `We acknowledge it within ${hoursInWords(STANDARD_CLOCK.acknowledgeHours)}, and in practice the same second. We aim to have answered or settled it within ${hoursInWords(STANDARD_CLOCK.resolveHours)}.`,
            "If you gave an email address, the reference is sent there too. It is used to answer you and for nothing else — never a newsletter, never passed to anybody.",
          ].map((step, index) => (
            <li key={step} className="flex gap-4 border-t border-hs-line pt-4">
              <span
                aria-hidden="true"
                className="hs-display text-[18px] leading-none font-semibold text-hs-accent-ink"
              >
                {index + 1}
              </span>
              <span className="text-[15px] leading-[1.6] text-hs-ink-2">{step}</span>
            </li>
          ))}
        </ol>
        <p className="text-sm leading-[1.6] text-hs-muted">
          {supportEmail.value
            ? `You can also write to ${supportEmail.value} if you would rather use your own email. A message sent that way still becomes a ticket.`
            : supportEmail.whileMissing}
        </p>
      </section>
    </article>
  );
}

/* ---------------------------------------------------------------------------
   The form
   ------------------------------------------------------------------------ */

/** A shape roughly the height of the form, so nothing on the page jumps. */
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

async function ContactForm({ searchParams }: { searchParams: Promise<Search> }) {
  const search = await searchParams;
  const problem = PROBLEMS[one(search, "problem")];
  const chosen = one(search, "subject");

  return (
    <form method="post" action="/api/tickets/contact" className="flex flex-col gap-8">
      {/* Not a real field. It is hidden from people and left alone by them, so
          anything in it means the sender filled in everything it could find. */}
      <div aria-hidden="true" className="sr-only">
        <label htmlFor="hs-company-website">Leave this empty</label>
        <input
          id="hs-company-website"
          type="text"
          name={HONEYPOT_FIELD}
          aria-hidden="true"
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

      {/* ── What it is about ──────────────────────────────────────────── */}
      <fieldset className="flex flex-col gap-4">
        <legend className="hs-display pb-1 text-[18px] leading-tight font-semibold text-hs-ink">
          What is it about?
        </legend>
        <div className="flex flex-col gap-2">
          {CONTACT_SUBJECTS.map((subject, index) => (
            <label
              key={subject.id}
              className="flex cursor-pointer items-start gap-4 rounded-hs-control border border-hs-line bg-hs-surface p-4 transition-[border-color,background-color] hs-dur-fast ease-hs-out hover:border-hs-accent has-[:checked]:border-hs-accent has-[:checked]:bg-hs-accent-soft has-[:focus-visible]:hs-focus-ring motion-reduce:transition-none"
            >
              <input
                type="radio"
                name="subject"
                value={subject.id}
                required
                defaultChecked={chosen ? chosen === subject.id : index === 0}
                className="mt-0.5 size-5 shrink-0 accent-hs-accent"
              />
              <span className="flex flex-col gap-1">
                <span className="text-[15px] leading-snug font-medium text-hs-ink">
                  {subject.label}
                </span>
                <span className="text-[13px] leading-[1.6] text-hs-ink-2">{subject.help}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      {/* ── Who you are ───────────────────────────────────────────────── */}
      <section aria-labelledby="you" className="flex flex-col gap-4">
        <h2 id="you" className="hs-display text-[18px] leading-tight font-semibold text-hs-ink">
          Who we are replying to
        </h2>

        <div className="flex flex-col gap-2">
          <label htmlFor="contact-name" className="text-[14px] leading-snug font-medium">
            Your name
          </label>
          <input
            id="contact-name"
            name="name"
            type="text"
            required
            maxLength={120}
            autoComplete="name"
            className="h-hs-tap w-full rounded-hs-control border border-hs-line bg-hs-surface px-4 text-[15px] text-hs-ink placeholder:text-hs-muted focus-visible:hs-focus-ring"
          />
        </div>

        <div className="flex flex-col gap-2">
          <label htmlFor="contact-email" className="text-[14px] leading-snug font-medium">
            Your email
          </label>
          <input
            id="contact-email"
            name="email"
            type="email"
            required
            maxLength={320}
            autoComplete="email"
            className="h-hs-tap w-full rounded-hs-control border border-hs-line bg-hs-surface px-4 text-[15px] text-hs-ink placeholder:text-hs-muted focus-visible:hs-focus-ring"
          />
          <p className="text-[13px] leading-[1.6] text-hs-muted">
            Kept with your message, because a question nobody can answer is not a question. Used to
            reply to you and for nothing else.
          </p>
        </div>
      </section>

      {/* ── The message ───────────────────────────────────────────────── */}
      <section aria-labelledby="message" className="flex flex-col gap-3">
        <h2
          id="message"
          className="hs-display text-[18px] leading-tight font-semibold text-hs-ink"
        >
          Your message
        </h2>
        <label htmlFor="contact-body" className="text-[14px] leading-snug font-medium">
          In your own words
        </label>
        <textarea
          id="contact-body"
          name="body"
          rows={7}
          required
          maxLength={5000}
          className="w-full rounded-hs-control border border-hs-line bg-hs-surface p-4 text-[15px] leading-relaxed text-hs-ink placeholder:text-hs-muted focus-visible:hs-focus-ring"
          placeholder="What you need, and anything that would help us answer it in one go."
        />
        <p className="text-[13px] leading-[1.6] text-hs-muted">
          What you write here is read by the person handling the ticket and by nobody else. It is
          never counted, never measured and never sent to any outside company. Please do not put a
          password or a payment card number in it — we would never ask for either.
        </p>
      </section>

      <BotCheck />

      <div className="flex flex-col gap-4 border-t border-hs-line pt-6">
        <button
          type="submit"
          className="inline-flex h-hs-tap items-center justify-center self-start rounded-hs-control bg-hs-accent px-6 text-[15px] font-medium text-hs-on-accent shadow-hs-rest transition-[transform,box-shadow,filter] hs-dur-fast ease-hs-out hover:-translate-y-px hover:brightness-[1.06] hover:shadow-hs-lift focus-visible:hs-focus-ring active:translate-y-px motion-reduce:transition-none motion-reduce:hover:translate-y-0"
        >
          Send this message
        </button>
        <p className="text-[14px] leading-[1.6] text-hs-ink-2">
          Sending this opens a ticket under{" "}
          <Link
            href={href("/legal/privacy")}
            className="text-hs-accent-ink underline underline-offset-4"
          >
            our privacy notice
          </Link>
          . Your name, your email and your message are kept with the ticket for as long as it takes
          to answer it, and for the retention period set out there.
        </p>
      </div>
    </form>
  );
}
