import type { ReportCategory } from "@/server/db/types";

/**
 * The clocks we hold ourselves to, written down once.
 *
 * Plain English: a grievance desk is only real if it says how long it takes and
 * then keeps to it. These are the promises, in hours, taken from the product
 * specification §4.8 and the Indian rules the site has to answer to:
 *
 *  · acknowledge any complaint within 24 hours — we aim for the same minute,
 *    because the ticket number is issued the instant the form is sent;
 *  · resolve within 15 days;
 *  · 72 hours where somebody is being impersonated;
 *  · 24 hours where the report is that a user is under 18, or that the content
 *    itself is unlawful — those two do not wait in a queue;
 *  · 3 hours for a lawful order from a court or a government department, and
 *    2 hours for intimate imagery. Both of those arrive through
 *    `/trust/takedown`, not through this form, and are HS-030's lane.
 *
 * Every number below is a promise printed on a page. Changing one here changes
 * what the page says, which is the point: the page can never drift away from
 * what the server actually does.
 */

/** How long a lane gives us, in hours. */
export type Clock = {
  /** By when the person hears from us. */
  readonly acknowledgeHours: number;
  /** By when it is finished, one way or the other. */
  readonly resolveHours: number;
  /** The name a page prints for this lane. */
  readonly label: string;
  /** Why this lane is faster or slower than the ordinary one. */
  readonly why: string;
};

const HOUR_IN_MS = 60 * 60 * 1000;

/** One day, three days, fifteen days — as hours, so there is one unit. */
const DAY_HOURS = 24;

/** The ordinary lane. Everything that is not on the fast list lands here. */
export const STANDARD_CLOCK: Clock = {
  acknowledgeHours: 24,
  resolveHours: 15 * DAY_HOURS,
  label: "Ordinary complaints",
  why: "Acknowledged within 24 hours — usually the same minute — and settled within 15 days.",
};

/** Somebody is pretending to be somebody else. */
export const IMPERSONATION_CLOCK: Clock = {
  acknowledgeHours: 24,
  resolveHours: 72,
  label: "Impersonation",
  why: "Pretending to be another person or company is settled within 72 hours.",
};

/** The two that never wait in a queue. */
export const URGENT_CLOCK: Clock = {
  acknowledgeHours: 1,
  resolveHours: 24,
  label: "A user under 18, or unlawful content",
  why: "Held the moment it is reported, and settled within 24 hours.",
};

/** A court or government order. Stated here so the page can print it; the desk for it is /trust/takedown. */
export const LAWFUL_ORDER_CLOCK: Clock = {
  acknowledgeHours: 1,
  resolveHours: 3,
  label: "A lawful order",
  why: "An order from a court or a government department is acted on within 3 hours, and intimate imagery within 2.",
};

/** Which clock a reported reason runs on. */
export function clockForReportCategory(category: ReportCategory): Clock {
  switch (category) {
    case "appears_under_18":
    case "illegal_content":
      return URGENT_CLOCK;
    case "not_the_real_owner":
      return IMPERSONATION_CLOCK;
    default:
      return STANDARD_CLOCK;
  }
}

/** The two moments a ticket row records, worked out from a clock. */
export function dueDatesFrom(clock: Clock, from: Date): {
  acknowledgeDueAt: string;
  resolveDueAt: string;
} {
  return {
    acknowledgeDueAt: new Date(from.getTime() + clock.acknowledgeHours * HOUR_IN_MS).toISOString(),
    resolveDueAt: new Date(from.getTime() + clock.resolveHours * HOUR_IN_MS).toISOString(),
  };
}

/**
 * "15 days", "72 hours", "24 hours" — never "1080 minutes".
 *
 * Short waits stay in hours even when they are whole days, because that is how
 * the rules are written and how they are read: "within 24 hours" and "within 72
 * hours" are the phrases people know. Only genuinely long waits become days.
 */
export function hoursInWords(hours: number): string {
  if (hours < 1) return "under an hour";
  if (hours <= 3 * DAY_HOURS) return hours === 1 ? "1 hour" : `${hours} hours`;
  if (hours % DAY_HOURS === 0) {
    const days = hours / DAY_HOURS;
    return days === 1 ? "1 day" : `${days} days`;
  }
  return `${hours} hours`;
}

/**
 * The statutory floor for a consumer complaint, printed on the grievance page
 * so a reader can see we answer faster than the law requires rather than
 * slower.
 */
export const CONSUMER_COMPLAINT_CLOCK = {
  acknowledgeHours: 48,
  resolveHours: 30 * DAY_HOURS,
} as const;

/** The window in which a decision may be taken to the appellate committee. */
export const APPELLATE_WINDOW_DAYS = 30;
