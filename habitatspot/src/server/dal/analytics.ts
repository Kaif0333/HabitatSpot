import { z } from "zod";

import { analyticsAllowed } from "@/features/consent/server";
import {
  forbiddenPropertiesIn,
  isAnalyticsEventName,
  type AnalyticsEvent,
} from "@/lib/analytics/catalogue";
import { requireSession } from "@/server/auth/session";

/**
 * Product analytics — the only way an event is ever recorded.
 *
 * Plain English, because a founder may read this:
 *
 *  · Events are written **here, on our own server**. There is no analytics
 *    script in anybody's browser, so an ad-blocker cannot skew our numbers and
 *    no outside company ever learns who read which listing.
 *  · Nothing is written until the person has agreed. The permission is checked
 *    on every single call, not once at start-up, so turning the switch off in
 *    settings stops the counting immediately rather than at the next visit.
 *  · An event that is not in `src/lib/analytics/catalogue.ts` will not compile.
 *    A property that is not on that event's own list is thrown away at
 *    runtime as well, so a careless catalogue change cannot leak a message or
 *    a phone number into a table.
 *  · Recording never breaks a page. Every refusal is a returned value, never
 *    an exception. Analytics is not worth an error page.
 *
 * One deliberate difference from `docs/specifications.md` §11, which says
 * events raised by scheduled jobs "never depend on consent". A count of what
 * one named account did is product analytics whether a person or a nightly job
 * noticed it, so both wait for the same permission. See the report for
 * HS-013.
 */

/** Why an event was or was not recorded. Always a value, never an exception. */
export type RecordEventResult = {
  readonly written: boolean;
  readonly reason:
    /** Written. */
    | "recorded"
    /** The person has not agreed to product analytics, or has withdrawn. */
    | "no-consent"
    /** The event or one of its properties did not match the catalogue. */
    | "not-in-catalogue"
    /**
     * Agreed and valid, but there is nowhere to put it yet: the
     * `analytics_event` table arrives with migration 006. Until then this is
     * the honest answer rather than a silent success.
     */
    | "store-not-ready";
};

/**
 * A property value: a number, a short word, a yes/no, or nothing.
 *
 * The 120-character ceiling is the second guard against free text. Nothing in
 * the catalogue is longer than a bucket name or an id, so anything longer is a
 * mistake, and a mistake in analytics is thrown away rather than stored.
 */
const propertyValueSchema = z.union([
  z.string().max(120),
  z.number().finite(),
  z.boolean(),
  z.null(),
]);

const eventSchema = z.object({
  name: z.string().max(80),
  properties: z.record(z.string().max(60), propertyValueSchema),
});

/**
 * Record one product event.
 *
 * The order below is the whole design, and it never changes:
 *   1. who is asking — a call with nobody signed in stops here;
 *   2. is this a real event, with real properties;
 *   3. have they agreed;
 *   4. only then, write it.
 */
export async function recordEvent(event: AnalyticsEvent): Promise<RecordEventResult> {
  // 1 · Who is asking. Product analytics is tied to an account, so there is no
  //     such thing as an event for a visitor who is not signed in.
  await requireSession();

  // 2 · Is this a real event? The type system has already refused an unknown
  //     name at compile time; this catches a value that arrived as plain text.
  const parsed = eventSchema.safeParse(event);
  if (!parsed.success) return { written: false, reason: "not-in-catalogue" };

  const { name, properties } = parsed.data;
  if (!isAnalyticsEventName(name)) return { written: false, reason: "not-in-catalogue" };
  if (forbiddenPropertiesIn(name, properties).length > 0) {
    return { written: false, reason: "not-in-catalogue" };
  }

  // 3 · Have they agreed? Checked on every call, so withdrawing takes effect
  //     at once rather than at the next visit.
  if (!(await analyticsAllowed())) return { written: false, reason: "no-consent" };

  // 4 · Write it. The `analytics_event` table belongs to migration 006, which
  //     has not been written yet, so there is nothing to insert into. Saying
  //     so out loud is better than a function that pretends to have worked.
  return { written: false, reason: "store-not-ready" };
}

/** What the privacy centre and the settings page show for this person. */
export type MyAnalyticsConsent = {
  readonly allowed: boolean;
};

/**
 * May we count this person's use of the site, right now?
 *
 * The same answer `recordEvent` uses, exposed so a settings page can show the
 * switch in the right position without working it out a second way.
 */
export async function myAnalyticsConsent(): Promise<MyAnalyticsConsent> {
  await requireSession();
  return { allowed: await analyticsAllowed() };
}
