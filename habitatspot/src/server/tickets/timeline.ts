import { grievanceCategoryLabel } from "./grievance";
import { reportReasonLabel } from "./reasons";
import type { ReportCategory, TicketKind, TicketStatus } from "@/server/db/types";

/**
 * What the tracker page is allowed to show, and the four steps it draws.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * Two rules govern this file, and both are privacy rules.
 *
 *  1. **The web address is the secret.** Anyone holding the reference can read
 *     the page — that is the whole point, because the person who was cheated is
 *     usually not signed in. So the page must be safe to forward: it shows
 *     where the complaint has got to and nothing that would identify anybody.
 *  2. **The reporter's own words never come back out.** They are in the hands
 *     of the person reviewing the complaint. Printing them on a page that a
 *     link opens would turn a forwarded link into a leak.
 *
 * That is why `PublicTicket` below has no reporter, no email, no free text and
 * no target — only the shape of the complaint and its clocks.
 * ─────────────────────────────────────────────────────────────────────────────
 */

/** Everything the tracker page may know about a ticket. */
export type PublicTicket = {
  /** The reference, as printed. */
  readonly reference: string;
  readonly kind: TicketKind;
  /** The reason or the complaint type, in the words the person chose. */
  readonly categoryLabel: string;
  readonly status: TicketStatus;
  /** When it arrived. */
  readonly createdAt: string;
  /** When we said we had it. */
  readonly acknowledgedAt: string | null;
  /** The promise: settled by this moment. */
  readonly resolveDueAt: string;
  readonly resolvedAt: string | null;
  /** What was decided, in plain words, including "nothing, and why". */
  readonly outcome: string | null;
};

/** The words for a ticket's category, whichever kind of ticket it is. */
export function ticketCategoryLabel(kind: TicketKind, category: string): string {
  if (kind === "report") return reportReasonLabel(category as ReportCategory);
  return grievanceCategoryLabel(category);
}

/** Where a step has got to. */
export type TimelineState = "done" | "current" | "waiting";

/** One step on the tracker's timeline. */
export type TimelineStep = {
  readonly key: "received" | "acknowledged" | "reviewing" | "decided";
  readonly title: string;
  /** One sentence saying what this step means. */
  readonly body: string;
  /** The real moment it happened, or `null` while it has not. */
  readonly at: string | null;
  readonly state: TimelineState;
};

/**
 * The four steps, with a real timestamp on each one that has happened.
 *
 * Nothing here is guessed: a step without a moment is drawn as waiting, never
 * as "probably done by now".
 */
export function publicTimeline(ticket: PublicTicket): readonly TimelineStep[] {
  const settled = ticket.status === "resolved" || ticket.status === "closed";
  const acknowledged = ticket.acknowledgedAt !== null;

  return [
    {
      key: "received",
      title: "Received",
      body: "Your complaint reached us and was given this reference.",
      at: ticket.createdAt,
      state: "done",
    },
    {
      key: "acknowledged",
      title: "Acknowledged",
      body: acknowledged
        ? "We confirmed we have it, and the clock started."
        : "We confirm every complaint within 24 hours.",
      at: ticket.acknowledgedAt,
      state: acknowledged ? "done" : "current",
    },
    {
      key: "reviewing",
      title: "Being looked at",
      body: settled
        ? "A person read it and reached a decision."
        : "A person is reading it against the rule it falls under.",
      at: null,
      state: settled ? "done" : acknowledged ? "current" : "waiting",
    },
    {
      key: "decided",
      title: settled ? "Decided" : "Decision",
      body: settled
        ? (ticket.outcome ?? "The decision is written below.")
        : "What we did, in plain words — including if we did nothing, and why.",
      at: ticket.resolvedAt,
      state: settled ? "done" : "waiting",
    },
  ];
}

/** True when this complaint is finished, one way or the other. */
export function isSettled(ticket: PublicTicket): boolean {
  return ticket.status === "resolved" || ticket.status === "closed";
}
