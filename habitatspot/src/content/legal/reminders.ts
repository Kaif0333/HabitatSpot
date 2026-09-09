/**
 * The yearly reminder — the community rules, emailed to everyone once a year.
 *
 * Plain English: the product rules say the community rules go to every person
 * with an account once a year. A promise like that is worth nothing unless
 * something in the code actually holds the date, so the date lives here, in
 * one place, and both the page and the scheduled job read it from here.
 *
 * The job that sends the email is a scheduled function next to the database
 * (build plan, part 3.2). It reads `YEARLY_REMINDERS`, works out whether the
 * anniversary has passed since it last sent, and sends. Nothing in this file
 * sends anything; it is the schedule, not the sender.
 */

import type { IsoDate, LegalDocSlug } from "./types";

/** One document that is re-sent on a fixed day every year. */
export type YearlyReminder = {
  readonly documentSlug: LegalDocSlug;
  /** The name of the scheduled job that sends it. */
  readonly job: string;
  /** The day of the month it goes out. */
  readonly dayOfMonth: number;
  /** The month, written the way people count them: 1 is January. */
  readonly month: number;
  /** The hour in Coordinated Universal Time. 4 is half past nine in India. */
  readonly hourUtc: number;
  /** The same instruction in the form a scheduler reads: minute hour day month weekday. */
  readonly cron: string;
  /** The schedule as a person would say it. Printed on the page. */
  readonly inWords: string;
  /** Why this document, and no other, is re-sent every year. */
  readonly why: string;
  /** The first time it goes out. */
  readonly firstDueOn: IsoDate;
};

/**
 * The one yearly reminder there is.
 *
 * 8 September is the day the rules were first published, so the anniversary
 * needs no separate decision and never drifts. Four in the morning, universal
 * time, is half past nine in the morning in India — inside working hours where
 * most of the first users are, and outside the busiest hour of the site.
 */
export const COMMUNITY_RULES_REMINDER: YearlyReminder = {
  documentSlug: "community-rules",
  job: "community-rules-yearly-reminder",
  dayOfMonth: 8,
  month: 9,
  hourUtc: 4,
  cron: "0 4 8 9 *",
  inWords: "Every year on 8 September",
  why: "The rules only work if people have read them. Once a year is often enough to keep them in mind and rare enough not to be ignored.",
  firstDueOn: "2027-09-08",
};

/** Every yearly reminder. One today, and the list is what the job reads. */
export const YEARLY_REMINDERS: readonly YearlyReminder[] = [
  COMMUNITY_RULES_REMINDER,
];

/**
 * The next time a reminder is due, on or after the moment given.
 *
 * Written out rather than pulled from a date library on purpose: it is eight
 * lines, it is tested, and a legal promise should not depend on a package.
 */
export function nextReminderDue(reminder: YearlyReminder, from: Date): Date {
  const due = (year: number) =>
    new Date(
      Date.UTC(year, reminder.month - 1, reminder.dayOfMonth, reminder.hourUtc),
    );

  const thisYear = due(from.getUTCFullYear());
  return thisYear.getTime() >= from.getTime()
    ? thisYear
    : due(from.getUTCFullYear() + 1);
}
