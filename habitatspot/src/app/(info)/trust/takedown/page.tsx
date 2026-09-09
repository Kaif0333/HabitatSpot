import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { href } from "@/lib/href";
import { privatePageMetadata } from "@/server/seo";
import {
  ORDER_BASES,
  ORDER_LANES,
  ORDER_LINK_LIFETIME_HOURS,
  verifyOrderLink,
  type OrderLinkRefusal,
} from "@/server/rules/legal";
import { LAWFUL_ORDER_CLOCK, hoursInWords } from "@/server/tickets/clocks";

import { TrustNav } from "../_nav";

/**
 * Legal and government orders — the fast lane.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * Three decisions worth knowing about this page.
 *
 *  1. **It is a desk, not an inbox.** The law gives three hours to act on a
 *     lawful order, and two where the material is intimate imagery. Nobody is
 *     awake for three hours out of every three. So an order sent from an
 *     address we can recognise as a public body's hides the content the moment
 *     it is submitted, and the founder confirms afterwards with one tap on a
 *     link that is signed and expires.
 *  2. **Every number on this page is read from the code that keeps the
 *     promise.** The hours come from `LAWFUL_ORDER_CLOCK` in
 *     `src/server/tickets/clocks.ts` and the grounds from
 *     `src/server/rules/legal.ts`, so the page cannot drift away from what the
 *     server actually does. Changing a lane changes both at once.
 *  3. **Ordinary users are sent away, kindly and immediately.** The first thing
 *     on the page after the heading says who it is for and links to the report
 *     form. A person whose landlord has been rude does not belong in a
 *     three-hour lane, and being told so plainly is better than a form that
 *     quietly goes nowhere.
 *
 * It works with scripting switched off: a plain form post reaches a route
 * handler, exactly like the report form.
 * ─────────────────────────────────────────────────────────────────────────────
 */
export const metadata: Metadata = privatePageMetadata({
  title: "Legal and government orders",
  description:
    "For courts, police, regulators and government departments. An order from a verified official address holds the content immediately.",
  path: "/trust/takedown",
});

/** What went wrong last time, when the browser has come back with `?problem=`. */
const PROBLEMS: Record<string, string> = {
  target:
    "We could not tell which listing, job or account that is. Paste the whole web address of the item, exactly as it appears in the browser.",
  "not-understood":
    "Fill in your name, your official email address, the web address of the content and the ground the order is made on.",
  "could-not-save":
    "We could not record that just now, and nothing was sent to anybody. Send it again in a moment.",
  limit: "That came in faster than we can record. Wait a moment and send it again.",
  origin: "That did not come from this page. Fill the form in here and send it again.",
};

/** What the sender sees when the order is on the record. */
const SENT: Record<string, string> = {
  held: "The order is recorded and the content is already out of sight. Keep the reference below — it is how you follow what we do next.",
  open: "The order is recorded and is with the officer named on our grievance page. Nothing has been hidden automatically, because the sending address is not one we can recognise as a public body's.",
};

type Search = Record<string, string | string[] | undefined>;

/** One value out of the address bar, whichever way the browser sent it. */
function one(search: Search, name: string): string {
  const value = search[name];
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

export default function Page(props: PageProps<"/trust/takedown">) {
  return (
    <article className="flex max-w-hs-prose flex-col gap-12">
      <header className="flex flex-col gap-5">
        <p className="text-xs font-medium uppercase tracking-[0.08em] text-hs-accent-ink">
          Trust and safety
        </p>
        <h1 className="hs-display text-[30px] font-semibold leading-[1.08] text-balance md:text-[44px]">
          Legal and government orders
        </h1>
        <p className="text-lg leading-relaxed text-hs-ink-2 md:text-xl">
          For courts, police services, regulators and government departments. An order sent from an
          official address holds the content the moment you press send. A person reads it
          afterwards, inside the {ORDER_LANES.standard.inWords} the law allows.
        </p>
        <TrustNav current="centre" />
      </header>

      <WhoThisIsFor />

      {/* The form reads the address bar, which is runtime information, so it
          streams in rather than holding the rest of the page up. */}
      <Suspense fallback={<FormSkeleton />}>
        <OrderIntake searchParams={props.searchParams} />
      </Suspense>

      <WhatHappensImmediately />
      <OurClocks />
      <WhatWeRecord />
    </article>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
 * 1 · Who this page is for
 * ───────────────────────────────────────────────────────────────────────── */

function WhoThisIsFor() {
  return (
    <section
      aria-labelledby="who"
      className="flex flex-col gap-4 rounded-hs-card border border-hs-line bg-hs-surface p-6"
    >
      <h2 id="who" className="hs-display text-[22px] font-semibold leading-tight md:text-[26px]">
        Who this page is for
      </h2>
      <p className="text-[15px] leading-relaxed text-hs-ink-2">
        Officials only: a judge or court registry, a police service or investigating agency, a
        regulator with statutory power, or an authorised officer of a government department. If that
        is not you, this is the wrong page — and using it does not make anything happen faster.
      </p>
      <div className="flex flex-col gap-3 border-t border-hs-line pt-4">
        <p className="text-[15px] font-medium leading-snug">
          Reporting a listing, a job advert, a message or a person?
        </p>
        <p className="text-[15px] leading-relaxed text-hs-ink-2">
          The report form is the right place, it needs no account, and it gives you a reference the
          same second.
        </p>
        <Link
          href={href("/trust/report")}
          className="inline-flex h-hs-tap items-center justify-center self-start rounded-hs-control bg-hs-accent px-6 text-[15px] font-medium text-hs-on-accent shadow-hs-rest transition-[transform,box-shadow,filter] hs-dur-fast ease-hs-out hover:-translate-y-px hover:brightness-[1.06] hover:shadow-hs-lift focus-visible:hs-focus-ring active:translate-y-px motion-reduce:transition-none motion-reduce:hover:translate-y-0"
        >
          Report something instead
        </Link>
        <p className="text-[14px] leading-relaxed text-hs-muted">
          Complaining about a decision we made, or about HabitatSpot itself?{" "}
          <Link
            href={href("/trust/grievance")}
            className="text-hs-accent-ink underline underline-offset-4"
          >
            The grievance desk takes that
          </Link>
          , and a named person answers it.
        </p>
      </div>
    </section>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
 * 2 · The order intake form
 * ───────────────────────────────────────────────────────────────────────── */

/** A shape the height of the form, so nothing on the page jumps. */
function FormSkeleton() {
  return (
    <div aria-hidden="true" className="flex flex-col gap-4">
      {[0, 1, 2, 3, 4].map((row) => (
        <div key={row} className="h-16 rounded-hs-control bg-hs-skeleton" />
      ))}
    </div>
  );
}

async function OrderIntake({ searchParams }: { searchParams: Promise<Search> }) {
  const search = await searchParams;

  // The one tap at the end of the emailed link lands back here, on the same
  // address as the desk itself, with the signed token on the end. One page,
  // one address: an official sends an order here and the founder confirms it
  // here, and there is no second web address to keep safe.
  const token = one(search, "t");
  if (token) return <ConfirmOneTap token={token} />;

  const problem = PROBLEMS[one(search, "problem")];
  const reference = one(search, "ref");
  const sent = SENT[one(search, "sent")];

  if (reference && sent) {
    return <OrderReceipt reference={reference} sentence={sent} />;
  }

  return <OrderForm problem={problem} />;
}

/* ─────────────────────────────────────────────────────────────────────────────
 * The one tap at the end of the link
 *
 * What makes this safe is the link, not this page. The token carries which
 * ticket, what is being confirmed and when it stops working, together with a
 * fingerprint made with a secret only our own server knows. Edit any character
 * of it and the fingerprint stops matching; leave it a couple of days and it
 * expires. Nothing is drawn until all of that has been checked, and the server
 * checks it again before it changes anything — this page having drawn a button
 * is not evidence of anything.
 * ───────────────────────────────────────────────────────────────────────── */

/** What a person is told when the link did not check out. */
const LINK_REFUSALS: Record<OrderLinkRefusal, string> = {
  malformed:
    "That link is not one of ours, or a mail reader cut it in half. Open the email again and use the whole link.",
  "bad-signature":
    "That link has been altered since we sent it, so it does nothing. Open the original email, or sign in and use the ticket.",
  expired:
    "That link has expired, so a forwarded email is never a permanent key. Sign in and open the ticket instead. Nothing changed in the meantime: whatever was hidden is still hidden.",
  "not-configured":
    "One-tap links are switched off here, because the signing secret has not been set. Sign in and open the ticket instead.",
};

function ConfirmOneTap({ token }: { token: string }) {
  const check = verifyOrderLink(token);

  if (!check.ok) {
    return (
      <section
        aria-labelledby="refused"
        className="flex flex-col gap-4 rounded-hs-card border border-hs-danger bg-hs-danger-soft p-6"
      >
        <h2 id="refused" className="hs-display text-[22px] font-semibold leading-tight">
          This link does nothing
        </h2>
        <p className="text-[15px] leading-relaxed text-hs-danger-ink">
          {LINK_REFUSALS[check.reason]}
        </p>
      </section>
    );
  }

  const keeping = check.claims.action === "confirm";

  return (
    <section aria-labelledby="one-tap" className="flex flex-col gap-6">
      <div className="flex flex-col gap-3 rounded-hs-card border border-hs-line bg-hs-surface p-6">
        <h2 id="one-tap" className="hs-display text-[22px] font-semibold leading-tight md:text-[26px]">
          {keeping ? "Keep this content hidden" : "Put this content back"}
        </h2>
        <p className="text-[15px] leading-relaxed text-hs-ink-2">
          {keeping
            ? "The content this order names is already out of sight. Confirming closes the order and tells the person who posted it which rule was applied."
            : "This lifts the automatic hold and puts the content back where it was. Do this when the order does not hold up, or when it named the wrong thing."}
        </p>
        <p className="text-[14px] leading-relaxed text-hs-muted">
          Order reference <span className="font-medium text-hs-ink">{check.claims.reference}</span>
        </p>
      </div>

      <form method="post" action="/api/tickets/takedown/confirm" className="flex flex-col gap-4">
        {/* Sent back exactly as it arrived. The server checks it again. */}
        <input type="hidden" name="token" value={token} />
        <button
          type="submit"
          className="inline-flex h-hs-tap items-center justify-center self-start rounded-hs-control bg-hs-accent px-6 text-[15px] font-medium text-hs-on-accent shadow-hs-rest transition-[transform,box-shadow,filter] hs-dur-fast ease-hs-out hover:-translate-y-px hover:brightness-[1.06] hover:shadow-hs-lift focus-visible:hs-focus-ring active:translate-y-px motion-reduce:transition-none motion-reduce:hover:translate-y-0"
        >
          {keeping ? "Keep it hidden" : "Put it back"}
        </button>
      </form>
    </section>
  );
}

/** What the official sees once the order is on the record. */
function OrderReceipt({ reference, sentence }: { reference: string; sentence: string }) {
  return (
    <section
      aria-labelledby="recorded"
      className="flex flex-col gap-4 rounded-hs-card border border-hs-accent bg-hs-accent-soft p-6"
    >
      <h2
        id="recorded"
        className="hs-display text-[22px] font-semibold leading-tight md:text-[26px]"
      >
        Your order is recorded
      </h2>
      <p className="text-[15px] leading-relaxed text-hs-ink-2">{sentence}</p>
      <p className="hs-display text-[26px] font-semibold tracking-[0.02em]">{reference}</p>
      <p className="text-[14px] leading-relaxed text-hs-ink-2">
        Quote that reference in any correspondence. You can follow it with the reference alone, and
        no account, on{" "}
        <Link
          href={href("/trust/grievance")}
          className="text-hs-accent-ink underline underline-offset-4"
        >
          the tracker
        </Link>
        .
      </p>
    </section>
  );
}

function OrderForm({ problem }: { problem: string | undefined }) {
  return (
    <form method="post" action="/api/tickets/takedown" className="flex flex-col gap-8">
      {problem ? (
        <p
          role="alert"
          className="rounded-hs-control border border-hs-danger bg-hs-danger-soft px-4 py-3 text-[14px] leading-relaxed text-hs-danger-ink"
        >
          {problem}
        </p>
      ) : null}

      <section aria-labelledby="intake" className="flex flex-col gap-3">
        <h2
          id="intake"
          className="hs-display text-[22px] font-semibold leading-tight md:text-[28px]"
        >
          Send the order
        </h2>
        <p className="text-[15px] leading-relaxed text-hs-ink-2">
          Five fields. Send the order itself by email as well if you have a signed copy, but do not
          wait for that — the clock starts when this form is sent, not when the paperwork arrives.
        </p>
      </section>

      {/* ── Who you are ───────────────────────────────────────────────── */}
      <section aria-labelledby="official" className="flex flex-col gap-4">
        <h3 id="official" className="hs-display text-[18px] font-semibold leading-tight">
          Who you are
        </h3>

        <div className="flex flex-col gap-2">
          <label htmlFor="sender-name" className="text-[14px] font-medium leading-snug">
            Your name and the body you act for
          </label>
          <input
            id="sender-name"
            name="senderName"
            type="text"
            required
            maxLength={200}
            autoComplete="name"
            className="h-hs-tap w-full rounded-hs-control border border-hs-line bg-hs-surface px-4 text-[15px] text-hs-ink placeholder:text-hs-muted focus-visible:hs-focus-ring"
          />
        </div>

        <div className="flex flex-col gap-2">
          <label htmlFor="sender-email" className="text-[14px] font-medium leading-snug">
            Your official email address
          </label>
          <input
            id="sender-email"
            name="senderEmail"
            type="email"
            required
            maxLength={320}
            autoComplete="email"
            spellCheck={false}
            className="h-hs-tap w-full rounded-hs-control border border-hs-line bg-hs-surface px-4 text-[15px] text-hs-ink placeholder:text-hs-muted focus-visible:hs-focus-ring"
          />
          <p className="text-[13px] leading-relaxed text-hs-muted">
            This one field decides whether the content is hidden before a person reads the order.
            Send it from the address ending your government or court registry issued you — a
            personal address still creates a ticket on the same clock, but nothing is hidden
            automatically.
          </p>
        </div>

        <div className="flex flex-col gap-2">
          <label htmlFor="order-reference" className="text-[14px] font-medium leading-snug">
            Your case or file number{" "}
            <span className="font-normal text-hs-muted">— you can leave this empty</span>
          </label>
          <input
            id="order-reference"
            name="orderReference"
            type="text"
            maxLength={200}
            autoComplete="off"
            className="h-hs-tap w-full rounded-hs-control border border-hs-line bg-hs-surface px-4 text-[15px] text-hs-ink placeholder:text-hs-muted focus-visible:hs-focus-ring"
          />
        </div>
      </section>

      {/* ── Which content ─────────────────────────────────────────────── */}
      <section aria-labelledby="content" className="flex flex-col gap-4">
        <h3 id="content" className="hs-display text-[18px] font-semibold leading-tight">
          Which content
        </h3>

        <div className="flex flex-col gap-2">
          <label htmlFor="target" className="text-[14px] font-medium leading-snug">
            The web address of the listing, job, message or account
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
            One address per order. Send a second order for a second item, so each one has its own
            reference and its own record.
          </p>
        </div>

        <fieldset className="flex flex-col gap-2">
          <legend className="pb-2 text-[14px] font-medium leading-snug">What is it?</legend>
          <div className="flex flex-wrap gap-2">
            {(
              [
                { value: "listing", label: "A listing or job advert" },
                { value: "message", label: "A message" },
                { value: "conversation", label: "A conversation" },
                { value: "account", label: "An account" },
              ] as const
            ).map((option, index) => (
              <label
                key={option.value}
                className="inline-flex min-h-hs-tap cursor-pointer items-center gap-3 rounded-hs-pill border border-hs-line bg-hs-surface px-4 text-[14px] transition-[border-color,background-color] hs-dur-fast ease-hs-out hover:border-hs-accent has-[:checked]:border-hs-accent has-[:checked]:bg-hs-accent-soft has-[:focus-visible]:hs-focus-ring motion-reduce:transition-none"
              >
                <input
                  type="radio"
                  name="targetType"
                  value={option.value}
                  defaultChecked={index === 0}
                  className="size-4 shrink-0 accent-hs-accent"
                />
                {option.label}
              </label>
            ))}
          </div>
        </fieldset>
      </section>

      {/* ── The legal basis ───────────────────────────────────────────── */}
      <fieldset className="flex flex-col gap-3">
        <legend className="hs-display pb-1 text-[18px] font-semibold leading-tight">
          The ground the order is made on
        </legend>
        {ORDER_BASES.map((spec, index) => (
          <label
            key={spec.basis}
            className="flex cursor-pointer items-start gap-4 rounded-hs-control border border-hs-line bg-hs-surface p-4 transition-[border-color,background-color] hs-dur-fast ease-hs-out hover:border-hs-accent has-[:checked]:border-hs-accent has-[:checked]:bg-hs-accent-soft has-[:focus-visible]:hs-focus-ring motion-reduce:transition-none"
          >
            <input
              type="radio"
              name="basis"
              value={spec.basis}
              required
              defaultChecked={index === 0}
              className="mt-0.5 size-5 shrink-0 accent-hs-accent"
            />
            <span className="flex flex-col gap-1">
              <span className="text-[15px] font-medium leading-snug">{spec.label}</span>
              <span className="text-[13px] leading-relaxed text-hs-ink-2">{spec.help}</span>
              <span className="text-[13px] leading-snug text-hs-accent-ink">
                Acted on within {hoursInWords(spec.actHours)}
              </span>
            </span>
          </label>
        ))}
      </fieldset>

      {/* ── The order itself ──────────────────────────────────────────── */}
      <section aria-labelledby="wording" className="flex flex-col gap-3">
        <h3 id="wording" className="hs-display text-[18px] font-semibold leading-tight">
          The direction itself
        </h3>
        <label htmlFor="body" className="text-[14px] font-medium leading-snug">
          What you are directing us to do, and under which provision
        </label>
        <textarea
          id="body"
          name="body"
          required
          rows={6}
          maxLength={5000}
          className="w-full rounded-hs-control border border-hs-line bg-hs-surface p-4 text-[15px] leading-relaxed text-hs-ink placeholder:text-hs-muted focus-visible:hs-focus-ring"
          placeholder="Quote the operative part of the order, and the section or rule it is made under."
        />
      </section>

      <div className="flex flex-col gap-4 border-t border-hs-line pt-6">
        <button
          type="submit"
          className="inline-flex h-hs-tap items-center justify-center self-start rounded-hs-control bg-hs-accent px-6 text-[15px] font-medium text-hs-on-accent shadow-hs-rest transition-[transform,box-shadow,filter] hs-dur-fast ease-hs-out hover:-translate-y-px hover:brightness-[1.06] hover:shadow-hs-lift focus-visible:hs-focus-ring active:translate-y-px motion-reduce:transition-none motion-reduce:hover:translate-y-0"
        >
          Send this order
        </button>
        <p className="text-[14px] leading-relaxed text-hs-ink-2">
          Sending this creates a reference the same second and, from a recognised official address,
          hides the content before anybody here has read a word of it.
        </p>
      </div>
    </form>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
 * 3 · What happens immediately
 * ───────────────────────────────────────────────────────────────────────── */

function WhatHappensImmediately() {
  const steps = [
    {
      title: "The content goes out of sight",
      body: "From a recognised official address, the item is hidden the moment you press send — before anybody here has read the order. Hidden, never deleted: putting it back is one click, and a wrongly held listing is a small harm next to unlawful material staying up overnight.",
    },
    {
      title: "The founder is asked to confirm, with one tap",
      body: `A signed link goes to the officer named on our grievance page, and to the appointed backup, on a phone. One tap keeps it hidden, one tap puts it back. The link stops working after ${hoursInWords(ORDER_LINK_LIFETIME_HOURS)}, so a forwarded email is not a permanent key.`,
    },
    {
      title: "An address we cannot recognise still gets a ticket",
      body: "Nothing is hidden automatically in that case, because a stranger claiming to be a court must not be able to switch off a listing by sending an email. Your order still has a reference and still runs on the clock below.",
    },
    {
      title: "The person who posted it is told what happened",
      body: "Once the hold is confirmed, the owner of the content is told which rule was applied and what they can do about it. They are never told who sent the order.",
    },
  ];

  return (
    <section aria-labelledby="immediately" className="flex flex-col gap-6">
      <h2
        id="immediately"
        className="hs-display text-[22px] font-semibold leading-tight md:text-[28px]"
      >
        What happens immediately
      </h2>
      <ol className="flex flex-col gap-5">
        {steps.map((step, index) => (
          <li key={step.title} className="flex gap-4">
            <span
              aria-hidden="true"
              className="mt-1 flex size-7 shrink-0 items-center justify-center rounded-hs-pill bg-hs-accent-soft text-[13px] font-semibold text-hs-accent-ink"
            >
              {index + 1}
            </span>
            <span className="flex flex-col gap-1">
              <span className="text-[16px] font-medium leading-snug">{step.title}</span>
              <span className="text-[15px] leading-relaxed text-hs-ink-2">{step.body}</span>
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
 * 4 · Our clocks
 * ───────────────────────────────────────────────────────────────────────── */

function OurClocks() {
  return (
    <section aria-labelledby="clocks" className="flex flex-col gap-5">
      <h2 id="clocks" className="hs-display text-[22px] font-semibold leading-tight md:text-[28px]">
        Our clocks
      </h2>
      <p className="text-[15px] leading-relaxed text-hs-ink-2">
        Two lanes, and both of them start when you press send rather than when somebody here opens
        an email.
      </p>

      <dl className="flex flex-col gap-3">
        {[ORDER_LANES.urgent, ORDER_LANES.standard].map((lane) => (
          <div
            key={lane.label}
            className="flex flex-col gap-1 rounded-hs-card border border-hs-line bg-hs-surface p-5"
          >
            <dt className="hs-display text-[24px] font-semibold leading-none">{lane.inWords}</dt>
            <dd className="text-[15px] leading-relaxed text-hs-ink-2">{lane.label}</dd>
          </div>
        ))}
      </dl>

      <p className="text-[15px] leading-relaxed text-hs-ink-2">
        We acknowledge every order within {hoursInWords(LAWFUL_ORDER_CLOCK.acknowledgeHours)} — in
        practice the same second, because the reference appears on your screen as you send it.
        Ordinary complaints from members of the public run on slower clocks, which are set out on{" "}
        <Link href={href("/trust")} className="text-hs-accent-ink underline underline-offset-4">
          the Trust &amp; Safety Centre
        </Link>
        .
      </p>
    </section>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
 * 5 · What we record, and for how long
 * ───────────────────────────────────────────────────────────────────────── */

function WhatWeRecord() {
  return (
    <section aria-labelledby="records" className="flex flex-col gap-5 border-t border-hs-line pt-8">
      <h2
        id="records"
        className="hs-display text-[22px] font-semibold leading-tight md:text-[28px]"
      >
        What we record, and for how long
      </h2>
      <ul className="flex flex-col gap-3 text-[15px] leading-relaxed text-hs-ink-2">
        <li>
          Every order, every hold and every release is written into a record that nobody — including
          us — can edit or delete afterwards. The database itself refuses the change.
        </li>
        <li>
          Each entry carries a fingerprint of the entry before it. Remove one and every later
          fingerprint stops matching, so a gap in the record is visible instead of silent.
        </li>
        <li>
          An entry holds who sent the order, the domain it came from, whether we recognised that
          domain, your case number, what we did, and the moment we did it.
        </li>
        <li>
          The record is kept for as long as the law requires and is produced on request to a court
          or a competent authority. Quote your reference and we will supply the chain around it.
        </li>
      </ul>
      <p className="text-[14px] leading-relaxed text-hs-muted">
        How we handle personal information generally is set out in our{" "}
        <Link
          href={href("/legal/privacy")}
          className="text-hs-accent-ink underline underline-offset-4"
        >
          privacy notice
        </Link>
        .
      </p>
    </section>
  );
}
