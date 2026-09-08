/**
 * The analytics catalogue — every product event we are allowed to record, and
 * nothing else.
 *
 * Plain English, because a founder may read this:
 *
 *  · This file is the complete list of the things we count. If an event is not
 *    written down here, the code that tries to send it will not compile. That
 *    is the point: "we'll tidy the event names later" is how an analytics set
 *    turns into a thousand slightly different spellings of the same thing.
 *  · Every event is written by **our own server**, from `src/server/dal/
 *    analytics.ts`. No script in the visitor's browser sends anything, so an
 *    ad-blocker cannot skew our own numbers and no outside company ever learns
 *    who read which listing (build plan §6.5).
 *  · Nothing here is sent to any third party. There is no advertising pixel on
 *    HabitatSpot and no code path that could load one.
 *  · Some things are **never** recorded, anywhere, at any time: chat text,
 *    phone numbers, email addresses, exact street addresses, candidate profile
 *    content, payment references, raw search text and free-text report
 *    reasons. That list is `NEVER_RECORDED` below and it is enforced at
 *    runtime as well as being written down.
 *
 * The catalogue mirrors `docs/specifications.md` §11. Where the two disagree,
 * this file is what actually runs, so change this file first.
 */

/** The nine families an event can belong to. Used for grouping, nothing more. */
export type EventGroup =
  | "navigation"
  | "listings"
  | "chat"
  | "money"
  | "spotlight"
  | "jobs"
  | "trust"
  | "account"
  | "quality";

/**
 * Which part of the system notices the thing happening.
 *
 *  · `person` — somebody did it: they searched, they opened a listing, they
 *    sent a message. Our server records it while handling their request.
 *  · `job`    — nobody did it just now: a listing expired overnight, a
 *    subscription renewed, a Spotlight cycle closed. A scheduled job records
 *    it afterwards.
 *
 * Both kinds are still product analytics about a named account, so both wait
 * for the same permission. See the note on consent in
 * `src/server/dal/analytics.ts`.
 */
export type EventSource = "person" | "job";

/** One line in the catalogue. */
export type EventDefinition = {
  readonly group: EventGroup;
  readonly source: EventSource;
  /** Plain English: what this event is for. Read by the founder, not by code. */
  readonly purpose: string;
  /**
   * The extra facts this event may carry, by name. An event may carry none.
   * Every value is a number, a short word, a yes/no or nothing — never free
   * text somebody typed.
   */
  readonly properties: readonly string[];
};

/**
 * The catalogue itself.
 *
 * `satisfies` rather than a plain type annotation on purpose: it checks every
 * entry against the shape above while keeping the exact event names and
 * property names, which is what makes an unknown event a compile-time error
 * further down.
 */
export const ANALYTICS_EVENTS = {
  // ── Navigation ───────────────────────────────────────────────────────────
  mode_switch: {
    group: "navigation",
    source: "person",
    purpose: "How often people move between Stay, Buy and Jobs.",
    properties: ["from", "to"],
  },
  search: {
    group: "navigation",
    source: "person",
    purpose:
      "Whether searches find anything. The words typed are never recorded — only how many characters there were.",
    properties: ["mode", "query_len", "geo", "radius_km", "results_count"],
  },
  filter_applied: {
    group: "navigation",
    source: "person",
    purpose: "Which filters earn their place on the results page.",
    properties: ["mode", "filter", "value_bucket"],
  },

  // ── Listings ─────────────────────────────────────────────────────────────
  listing_view: {
    group: "listings",
    source: "person",
    purpose: "How many people reach a listing, and from where.",
    properties: ["mode", "listing_id", "is_spotlight", "position", "source"],
  },
  listing_saved: {
    group: "listings",
    source: "person",
    purpose: "Which listings people save and come back to.",
    properties: ["mode", "listing_id"],
  },
  listing_created: {
    group: "listings",
    source: "person",
    purpose: "How many people start a listing, and with how many photos.",
    properties: ["mode", "type", "photo_count"],
  },
  listing_published: {
    group: "listings",
    source: "person",
    purpose: "How many started listings actually go live.",
    properties: ["mode", "listing_id"],
  },
  listing_expired: {
    group: "listings",
    source: "job",
    purpose: "How much of the marketplace goes stale, and how fast.",
    properties: ["mode", "listing_id"],
  },

  // ── Chat ─────────────────────────────────────────────────────────────────
  chat_opened: {
    group: "chat",
    source: "person",
    purpose: "How often a listing turns into a conversation.",
    properties: ["mode", "listing_id"],
  },
  message_sent: {
    group: "chat",
    source: "person",
    purpose:
      "How busy conversations are, and how often the contact redactor fires. The message itself is never recorded.",
    properties: ["mode", "thread_id", "contact_detected"],
  },
  contact_hidden: {
    group: "chat",
    source: "job",
    purpose: "How often contact details are taken out of a message.",
    properties: ["thread_id"],
  },
  contact_unhide_click: {
    group: "chat",
    source: "person",
    purpose: "How often somebody asks to reveal the hidden digits.",
    properties: ["thread_id", "role"],
  },

  // ── Money ────────────────────────────────────────────────────────────────
  paywall_shown: {
    group: "money",
    source: "person",
    purpose: "Which moment brings up the price, and which price was shown.",
    properties: ["trigger", "plan", "price", "currency"],
  },
  checkout_started: {
    group: "money",
    source: "person",
    purpose: "How many people who see a price begin to pay.",
    properties: ["plan", "price"],
  },
  premium_purchase: {
    group: "money",
    source: "job",
    purpose: "A subscription began. Never the payment reference.",
    properties: ["plan", "price", "currency"],
  },
  premium_renewed: {
    group: "money",
    source: "job",
    purpose: "A subscription renewed, so we can see how many people stay.",
    properties: ["plan"],
  },
  premium_churned: {
    group: "money",
    source: "job",
    purpose: "A subscription ended, and which of our fixed reasons applied.",
    properties: ["plan", "reason"],
  },
  refund_issued: {
    group: "money",
    source: "job",
    purpose: "Money went back to somebody, and under which published rule.",
    properties: ["plan", "reason"],
  },

  // ── Spotlight ────────────────────────────────────────────────────────────
  spotlight_view: {
    group: "spotlight",
    source: "person",
    purpose: "A paid slot was on screen — the number a Spotlight refund rests on.",
    properties: ["mode", "listing_id", "slot"],
  },
  spotlight_click: {
    group: "spotlight",
    source: "person",
    purpose: "A paid slot was opened by somebody, not merely displayed.",
    properties: ["mode", "listing_id", "slot"],
  },
  spotlight_purchase: {
    group: "spotlight",
    source: "job",
    purpose: "A slot was bought for one micro-market for one cycle.",
    properties: ["slot", "price"],
  },
  bid_placed: {
    group: "spotlight",
    source: "person",
    purpose: "Somebody bid for a slot, and how far above the floor.",
    properties: ["slot", "amount", "is_top"],
  },
  bid_outbid: {
    group: "spotlight",
    source: "person",
    purpose: "A bid was beaten, which tells us how lively an auction really is.",
    properties: ["slot"],
  },
  bid_won: {
    group: "spotlight",
    source: "job",
    purpose: "A bid won its slot, which closes that cycle's auction.",
    properties: ["slot", "amount"],
  },
  spotlight_week_closed: {
    group: "spotlight",
    source: "job",
    purpose: "A Spotlight cycle finished and its slots were settled.",
    properties: ["slot"],
  },

  // ── Jobs ─────────────────────────────────────────────────────────────────
  job_view: {
    group: "jobs",
    source: "person",
    purpose: "How many people reach a job advert.",
    properties: ["job_id", "position", "source"],
  },
  job_apply: {
    group: "jobs",
    source: "person",
    purpose: "How many of those apply. The application itself is never recorded.",
    properties: ["job_id"],
  },
  application_status_changed: {
    group: "jobs",
    source: "job",
    purpose: "Whether employers actually reply to applicants.",
    properties: ["job_id", "status"],
  },

  // ── Trust ────────────────────────────────────────────────────────────────
  report_submitted: {
    group: "trust",
    source: "person",
    purpose:
      "How much is reported and for which reason. The reporter's own words are never recorded.",
    properties: ["target_type", "reason"],
  },
  moderation_action: {
    group: "trust",
    source: "job",
    purpose: "Which moderation rule fired, and what it did about it.",
    properties: ["rule", "action"],
  },
  grievance_opened: {
    group: "trust",
    source: "job",
    purpose: "A grievance was raised, so the clock can be measured.",
    properties: ["category"],
  },
  grievance_closed: {
    group: "trust",
    source: "job",
    purpose: "A grievance was settled, and how long it took.",
    properties: ["category", "hours_taken"],
  },

  // ── Account ──────────────────────────────────────────────────────────────
  signup_started: {
    group: "account",
    source: "person",
    purpose: "How many people begin an account, and by which route.",
    properties: ["method"],
  },
  signup_completed: {
    group: "account",
    source: "person",
    purpose: "How many people finish making an account.",
    properties: ["method"],
  },
  login: {
    group: "account",
    source: "person",
    purpose: "How often people come back, and by which route.",
    properties: ["method"],
  },
  push_opt_in: {
    group: "account",
    source: "person",
    purpose: "Whether people accept notifications when we ask.",
    properties: ["granted"],
  },
  email_digest_sent: {
    group: "account",
    source: "job",
    purpose: "The daily digest email went out to somebody.",
    properties: ["kind"],
  },
  email_digest_clicked: {
    group: "account",
    source: "person",
    purpose: "Somebody came back from the digest.",
    properties: ["kind"],
  },

  // ── Quality ──────────────────────────────────────────────────────────────
  web_vital: {
    group: "quality",
    source: "person",
    purpose: "How fast and how steady a page really was for a real person.",
    properties: ["name", "value", "rating", "route", "mode"],
  },
} as const satisfies Record<string, EventDefinition>;

/** Every event name we know. Anything else is a mistake, not a new event. */
export type AnalyticsEventName = keyof typeof ANALYTICS_EVENTS;

/** The names as a plain list, for the admin page and for tests. */
export const ANALYTICS_EVENT_NAMES = Object.keys(
  ANALYTICS_EVENTS,
) as readonly AnalyticsEventName[];

/** The property names one particular event is allowed to carry. */
export type AnalyticsPropertyName<N extends AnalyticsEventName> =
  (typeof ANALYTICS_EVENTS)[N]["properties"][number];

/**
 * What a property may hold. Numbers, short words, yes/no, or nothing.
 *
 * Deliberately narrow. An object or a list would be somewhere for a stray
 * message or a whole listing record to hide.
 */
export type AnalyticsPropertyValue = string | number | boolean | null;

/** The property bag for one event, with that event's names and no others. */
export type AnalyticsProperties<N extends AnalyticsEventName> = Readonly<
  Record<AnalyticsPropertyName<N>, AnalyticsPropertyValue>
>;

/**
 * One event, ready to record.
 *
 * Written as a union over every name in the catalogue, which is what makes
 * `{ name: "listing_viewd", … }` a compile-time error rather than a row of
 * rubbish in the database six months later.
 */
export type AnalyticsEvent = {
  [N in AnalyticsEventName]: {
    readonly name: N;
    readonly properties: AnalyticsProperties<N>;
  };
}[AnalyticsEventName];

/**
 * The five facts every event carries besides its own properties. They are
 * added by the server, not by the caller, so they cannot be faked or forgotten.
 */
export const CONTEXT_PROPERTIES = [
  "mode",
  "app_version",
  "locale",
  "device",
  "environment",
] as const;

export type AnalyticsContext = Readonly<
  Record<(typeof CONTEXT_PROPERTIES)[number], string>
>;

/**
 * Names that must never appear on an event, whatever the catalogue says.
 *
 * This is the belt beside the braces. The catalogue already lists the only
 * properties each event may carry, so nothing on this list can get through by
 * accident; the runtime check exists so that a careless catalogue entry added
 * next year fails a test instead of quietly shipping.
 *
 * A bare "name" is deliberately not on the list: `web_vital` carries the name
 * of the measurement (largest paint, layout shift), which is not a person's
 * name. The three ways a person's name could actually be written are listed
 * instead.
 */
export const NEVER_RECORDED = [
  "message",
  "message_body",
  "body",
  "text",
  "phone",
  "phone_number",
  "email",
  "address",
  "street",
  "exact_location",
  "lat",
  "lng",
  "resume",
  "cv",
  "candidate_profile",
  "payment_id",
  "payment_reference",
  "card",
  "query",
  "query_text",
  "search_text",
  "reason_text",
  "report_text",
  "free_text",
  "full_name",
  "display_name",
  "person_name",
] as const;

/** Is this a name in the catalogue? Used where a name arrives as plain text. */
export function isAnalyticsEventName(
  value: unknown,
): value is AnalyticsEventName {
  return (
    typeof value === "string" &&
    Object.prototype.hasOwnProperty.call(ANALYTICS_EVENTS, value)
  );
}

/** The catalogue entry for one event. */
export function analyticsEventDefinition(
  name: AnalyticsEventName,
): EventDefinition {
  return ANALYTICS_EVENTS[name];
}

/**
 * The property names this event is allowed to carry, at runtime.
 *
 * The type system already knows this. This is the same fact in a form a
 * validator can use on a value that arrived as plain text.
 */
export function allowedPropertyNames(
  name: AnalyticsEventName,
): readonly string[] {
  return ANALYTICS_EVENTS[name].properties;
}

/**
 * Anything on this event that must never be recorded, or a property the
 * catalogue does not list. An empty list means the event is safe to write.
 */
export function forbiddenPropertiesIn(
  name: AnalyticsEventName,
  properties: Readonly<Record<string, unknown>>,
): readonly string[] {
  const allowed = new Set<string>(allowedPropertyNames(name));
  const banned = new Set<string>(NEVER_RECORDED);
  const found: string[] = [];

  for (const key of Object.keys(properties)) {
    if (banned.has(key) || !allowed.has(key)) found.push(key);
  }

  return found;
}
