import {
  addTicketNote,
  createGrievanceTicket,
  createReportTicket,
  type TicketGateway,
  type TicketNoteInput,
} from "@/server/dal/tickets";
import { recordEvent } from "@/server/dal/analytics";
import type { RegionClass } from "@/lib/region";
import { withLimit, type ServerAction, type TrustLevel } from "@/server/rules/limits";
import { getBotCheckService, getEmailService } from "@/server/services";
import type { ReportCategory } from "@/server/db/types";

import { clockForReportCategory, dueDatesFrom, STANDARD_CLOCK, type Clock } from "./clocks";
import { grievanceAcknowledgementEmail, reportAcknowledgementEmail } from "./emails";
import { grievanceCategoryLabel, isGrievanceCategory } from "./grievance";
import {
  isReasonAllowedFor,
  isReportSubject,
  reportSubjectSpec,
  type ReportSubject,
} from "./reasons";

/**
 * Taking a complaint in: the rate limit, the bot check, the write, the email.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * Four promises this file keeps, in this order, every time:
 *
 *  1. **The limit is spent before anything else happens.** Both actions below
 *     are wrapped in `withLimit()`, which is the only thing in the project that
 *     can produce a `ServerAction` — a plain function does not fit the type, so
 *     an endpoint without a rate limit does not compile.
 *  2. **The bot check runs on reporting**, which is one of the five actions the
 *     specification names. A token that does not check out is refused. A report
 *     that arrives with no token at all is taken, and noted in our own logs —
 *     see the long comment on `botCheckBlocks` for why that line is drawn where
 *     it is.
 *  3. **The free text never leaves the database.** The only thing counted is
 *     which reason was picked and what kind of thing it was about. The
 *     catalogue in `src/lib/analytics/catalogue.ts` refuses anything else, and
 *     the test beside this file proves the words themselves are refused.
 *  4. **A refusal is a value, never an exception.** Nothing here throws at a
 *     page, so no stack trace can reach a screen.
 * ─────────────────────────────────────────────────────────────────────────────
 */

/** Why a complaint was not taken. Always a sentence somebody can act on. */
export type IntakeRefusal = {
  readonly ok: false;
  readonly reason: "not-understood" | "bot-check-failed" | "could-not-save";
  readonly message: string;
};

/** What comes back when a complaint has been taken. */
export type IntakeReceipt = {
  readonly ok: true;
  /** The reference, shown on screen the same second. */
  readonly reference: string;
  /** The clock this complaint runs on, so the screen can print the promise. */
  readonly clock: Clock;
  /** True when we had an address and really asked the email company to send. */
  readonly emailAttempted: boolean;
  /** True when the email company accepted it. */
  readonly emailSent: boolean;
};

export type IntakeOutcome = IntakeReceipt | IntakeRefusal;

/** Everything both intakes need to know about who is asking. */
type Asker = {
  /** The signed-in account, or `null` for the signed-out path. */
  readonly accountId: string | null;
  /** The one-way key the proxy makes from the address. Never a raw address. */
  readonly addressKey: string | null;
  readonly trustLevel?: TrustLevel;
  /** The Cloudflare token the browser produced, when there was one. */
  readonly botToken?: string | null;
  /** Which privacy rules the sender falls under, as seen at the edge. */
  readonly regionClass?: RegionClass;
};

/* ─────────────────────────────────────────────────────────────────────────────
 * The bot check
 * ───────────────────────────────────────────────────────────────────────── */

/**
 * What the bot check decided, and whether that decision should stop us.
 *
 * The line this draws is between **a token that is wrong** and **no token at
 * all**, and it is drawn deliberately:
 *
 *  · A token that is wrong or has expired means somebody sent us one and it did
 *    not check out. That is refused.
 *  · No token at all means the check never ran — scripting is off, the script
 *    was blocked, the visitor is on a locked-down browser, or (today) our own
 *    content-security policy does not yet name Cloudflare's domain. Refusing
 *    there would mean refusing to hear a complaint from exactly the people most
 *    likely to have one. So the report is taken and a line goes into our own
 *    logs, the same as when Cloudflare itself cannot be reached.
 *
 * A report taken without the check is not defenceless: the rate limit has
 * already been spent, the honeypot field has already been read, and the request
 * has already been shown to come from one of our own pages.
 */
async function botCheckBlocks(token: string | null | undefined): Promise<boolean> {
  const service = getBotCheckService();
  // Not set up (the settings are due at the 50 % checkpoint). There is nothing
  // to check against, so there is nothing to fail.
  if (!service.ready) return false;

  const answer = await service.verify(token, "report");
  if (answer.human) return false;

  if (answer.reason === "missing" || answer.reason === "unavailable") {
    console.warn(
      `The bot check did not run (${answer.reason}). The report was taken without it.`,
    );
    return false;
  }
  return true;
}

/* ─────────────────────────────────────────────────────────────────────────────
 * Reporting something
 * ───────────────────────────────────────────────────────────────────────── */

export type SubmitReportInput = Asker & {
  /** Built by the route handler, never anywhere else. */
  readonly gateway: TicketGateway;
  /** Which of the four things is being reported. */
  readonly subject: string;
  /** The reason, picked from that subject's own list. */
  readonly category: string;
  /** The thing itself. */
  readonly targetId: string;
  /** The reporter's own words. Optional. */
  readonly detail?: string;
  /**
   * Where to send the reference. Optional, used once, and **never stored** —
   * see the note on the send below.
   */
  readonly email?: string;
};

/**
 * Take a report.
 *
 * Counted against `report_submit`: ten a day, and one about the same thing per
 * thirty days. The second of those is keyed on the target, which is why a
 * report always has one — a report about nothing in particular is a grievance,
 * and the page says so and links there.
 */
export const submitReport: ServerAction<SubmitReportInput, IntakeOutcome> = withLimit(
  "report_submit",
  (input) => ({
    accountId: input.accountId,
    addressKey: input.addressKey,
    target: input.targetId,
    trustLevel: input.trustLevel,
  }),
  async (input): Promise<IntakeOutcome> => {
    if (!isReportSubject(input.subject) || !isReasonAllowedFor(input.subject, input.category)) {
      return {
        ok: false,
        reason: "not-understood",
        message: "Choose what you are reporting and one of the reasons listed.",
      };
    }

    if (await botCheckBlocks(input.botToken)) {
      return {
        ok: false,
        reason: "bot-check-failed",
        message: "That check did not pass. Reload the page and send it again.",
      };
    }

    const spec = reportSubjectSpec(input.subject as ReportSubject);
    const category = input.category as ReportCategory;
    const clock = clockForReportCategory(category);
    const due = dueDatesFrom(clock, new Date());

    let reference: string;
    try {
      const receipt = await createReportTicket(input.gateway, {
        ticket: {
          kind: "report",
          category,
          // A short line naming the shape of the complaint. Never the words the
          // person typed: a subject is read in lists and in notifications.
          subject: `Report about a ${spec.itemNoun}`,
          acknowledgeDueAt: due.acknowledgeDueAt,
          resolveDueAt: due.resolveDueAt,
        },
        targetType: spec.targetType,
        targetId: input.targetId,
        category,
        detail: input.detail,
      });
      reference = receipt.reference;
    } catch {
      return {
        ok: false,
        reason: "could-not-save",
        message: "We could not record that just now. Nothing was lost — send it again in a moment.",
      };
    }

    // Counting: the kind of thing and the reason, and nothing else. The words
    // the person typed are not passed in, and the catalogue would refuse them
    // if they were.
    if (input.accountId) {
      try {
        await recordEvent({
          name: "report_submitted",
          properties: { target_type: spec.targetType, reason: category },
        });
      } catch {
        // Counting is never worth a failed report.
      }
    }

    const message = reportAcknowledgementEmail({
      reference,
      reasonLabel: spec.reasons.find((r) => r.category === category)?.label ?? "Reported",
      clock,
    });
    const sent = await sendAcknowledgement(input.email, message);

    return { ok: true, reference, clock, ...sent };
  },
);

/* ─────────────────────────────────────────────────────────────────────────────
 * Complaining to the grievance officer
 * ───────────────────────────────────────────────────────────────────────── */

export type SubmitGrievanceInput = Asker & {
  readonly gateway: TicketGateway;
  readonly category: string;
  readonly name: string;
  readonly email: string;
  readonly body: string;
};

/**
 * Take a complaint to the grievance officer.
 *
 * Counted against `api_route` — sixty a minute per address — because a
 * grievance has no bucket of its own in the limits table and must never be the
 * thing somebody cannot send. A person with a real complaint sends one.
 */
export const submitGrievance: ServerAction<SubmitGrievanceInput, IntakeOutcome> = withLimit(
  "api_route",
  (input) => ({ accountId: input.accountId, addressKey: input.addressKey }),
  async (input): Promise<IntakeOutcome> => {
    if (!isGrievanceCategory(input.category)) {
      return {
        ok: false,
        reason: "not-understood",
        message: "Choose what your complaint is about from the list.",
      };
    }

    const clock = STANDARD_CLOCK;
    const due = dueDatesFrom(clock, new Date());
    const categoryLabel = grievanceCategoryLabel(input.category);

    let reference: string;
    try {
      const receipt = await createGrievanceTicket(input.gateway, {
        ticket: {
          kind: "grievance",
          category: input.category,
          subject: categoryLabel,
          acknowledgeDueAt: due.acknowledgeDueAt,
          resolveDueAt: due.resolveDueAt,
        },
        name: input.name,
        email: input.email,
        body: input.body,
        regionClass: input.regionClass ?? "other",
      });
      reference = receipt.reference;
    } catch {
      return {
        ok: false,
        reason: "could-not-save",
        message: "We could not record that just now. Nothing was lost — send it again in a moment.",
      };
    }

    const message = grievanceAcknowledgementEmail({ reference, categoryLabel, clock });
    const sent = await sendAcknowledgement(input.email, message);

    return { ok: true, reference, clock, ...sent };
  },
);

/* ─────────────────────────────────────────────────────────────────────────────
 * Adding to a complaint that already exists
 * ───────────────────────────────────────────────────────────────────────── */

export type AddToTicketInput = Asker & {
  readonly gateway: TicketGateway;
  readonly note: TicketNoteInput;
};

/** Whether anything was added. Never says whether the reference exists. */
export type AddToTicketOutcome = { readonly ok: true } | IntakeRefusal;

/**
 * Add information to a complaint.
 *
 * Note what comes back when the reference is unknown: `{ ok: true }`, the same
 * as a success. That is deliberate. Telling somebody "no such reference" here
 * would turn this form into a way of finding out which references exist, and
 * the whole design of the tracker rests on that being impossible.
 */
export const addToTicket: ServerAction<AddToTicketInput, AddToTicketOutcome> = withLimit(
  "api_route",
  (input) => ({ accountId: input.accountId, addressKey: input.addressKey }),
  async (input): Promise<AddToTicketOutcome> => {
    try {
      await addTicketNote(input.gateway, {
        ...input.note,
        regionClass: input.regionClass ?? "other",
      });
    } catch {
      return {
        ok: false,
        reason: "could-not-save",
        message: "We could not add that just now. Try again in a moment.",
      };
    }
    return { ok: true };
  },
);

/* ─────────────────────────────────────────────────────────────────────────────
 * The acknowledgement itself
 * ───────────────────────────────────────────────────────────────────────── */

/**
 * Send the acknowledgement, and report honestly whether it went.
 *
 * Two things worth knowing:
 *
 *  · An address given on the report form is used **once, here, and is not
 *    stored**. Nothing on the report needs it afterwards: the reference is how
 *    somebody follows their complaint, and asking for a name and an address a
 *    second time would be collecting more than we need. A grievance is
 *    different — a complaint has to be answerable, so that address is kept with
 *    the message.
 *  · A failed send never fails the complaint. The reference is already on the
 *    screen, and the screen says to keep it.
 */
async function sendAcknowledgement(
  to: string | undefined,
  message: { subject: string; text: string },
): Promise<{ emailAttempted: boolean; emailSent: boolean }> {
  const address = to?.trim();
  if (!address) return { emailAttempted: false, emailSent: false };

  const email = getEmailService();
  if (!email.ready) {
    console.warn("No email settings, so no acknowledgement was sent for a complaint.");
    return { emailAttempted: false, emailSent: false };
  }

  try {
    await email.send({ to: address, subject: message.subject, text: message.text });
    return { emailAttempted: true, emailSent: true };
  } catch {
    // The reference is already in the person's hands. Say nothing on screen
    // about our email company having a bad day.
    console.warn("The acknowledgement email was not accepted by the email company.");
    return { emailAttempted: true, emailSent: false };
  }
}
