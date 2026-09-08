import { createHmac, randomBytes } from "node:crypto";
import { z } from "zod";

import { checkRateLimit, setRateLimiter } from "@/server/services/rateLimit";
import type { RateDecision, RateLimiter } from "@/server/services/rateLimit";

/**
 * Every rate limit HabitatSpot has, written down once.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * Plain English, because this file decides when a real person is told "not
 * yet":
 *
 * A limit is a bucket of tokens. "Twenty messages an hour" is a bucket that
 * holds twenty and fills back up steadily — one token every three minutes —
 * rather than emptying and resetting on the hour. Somebody who sends twenty in
 * a minute waits three minutes for the twenty-first. Somebody who sends one an
 * hour never learns the limit exists.
 *
 * The counting itself happens inside the database, in one statement, so two
 * requests arriving at the same instant can never both be told yes for the last
 * token (`supabase/migrations/002_rate_limit.sql`). This file decides *which*
 * bucket, *how big*, *whose*, and *what the person is told*.
 *
 * Three rules this file exists to keep:
 *
 *  1. **No endpoint can forget its limit.** `withLimit()` is the only thing
 *     that can produce a `ServerAction`, and a server action is what every form
 *     on the site has to export. A plain function will not fit the type, so
 *     forgetting is caught while the code is written, not in production.
 *  2. **A breach is an answer, never a crash.** It comes back as an ordinary
 *     value with a sentence a person can read and the wait in plain words. No
 *     error is thrown, so no stack trace can ever reach a screen.
 *  3. **The table below is the whole table.** Every row of the build plan §6.4
 *     and product specification §4.4 is here, including the handful that are
 *     not token buckets at all — those are marked `enforcedElsewhere` with the
 *     numbers still written down, so nobody has to go looking.
 * ─────────────────────────────────────────────────────────────────────────────
 */

/* ─────────────────────────────────────────────────────────────────────────────
 * Time, written once
 * ───────────────────────────────────────────────────────────────────────── */

const SECOND = 1;
const MINUTE = 60 * SECOND;
const FIVE_MINUTES = 5 * MINUTE;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const THIRTY_DAYS = 30 * DAY;

/* ─────────────────────────────────────────────────────────────────────────────
 * The shapes
 * ───────────────────────────────────────────────────────────────────────── */

/**
 * How much somebody has earned. 0 is brand new, 3 is long-established.
 * The ladder itself is described in the product specification; all this file
 * needs is that some allowances grow with it.
 */
export type TrustLevel = 0 | 1 | 2 | 3;

/** From this level up, the invisible bot check is skipped entirely. */
export const BOT_CHECK_SKIPPED_FROM_TRUST_LEVEL: TrustLevel = 2;

/**
 * The five actions that get the invisible bot check, and no others.
 * The check itself lives in `src/server/services/botCheck.ts`; this is the
 * list, kept beside the limits because the two are always read together.
 */
export const BOT_CHECKED_ACTIONS = [
  "sign_up",
  "listing_create",
  "conversation_start",
  "report_submit",
  "password_reset",
] as const;

/** Who a bucket is counted against. */
export type LimitKeyedBy =
  /** The signed-in account. */
  | "account"
  /** The one-way key the proxy makes from the visitor's address. */
  | "address"
  /** The email address somebody typed, before any account exists. */
  | "email"
  /** The listing, message or account being acted upon. */
  | "target"
  /** A single one-time code. */
  | "code";

/** A fixed number, or one that grows with trust. `null` means no limit at all. */
export type Allowance =
  | { readonly kind: "flat"; readonly count: number }
  | {
      readonly kind: "byTrust";
      /** One entry per trust level, 0 to 3. `null` is "unlimited". */
      readonly counts: readonly [number, number, number, number | null];
    };

/** One bucket: how many, how long, and whose. */
export type LimitRule = {
  /** Names the bucket alongside the limit, e.g. `hour` in `message_send.hour`. */
  readonly window: string;
  readonly allowance: Allowance;
  readonly windowSeconds: number;
  readonly keyedBy: LimitKeyedBy;
};

/** What happens on top of the refusal itself. */
export type BreachAction =
  /** Say no, plainly, with the wait. */
  | "refuse"
  /** Say no and put the invisible bot check in front of the next attempt. */
  | "bot-check"
  /** Say no and shut this address out for twenty-four hours. */
  | "block-24h"
  /** Say nothing that reveals anything — the password-reset case. */
  | "quiet";

/** A ceiling that is counted somewhere else, not a rate. */
export type FixedCap = {
  readonly allowance: Allowance;
  /** What it is counted per, e.g. "account" or "listing". */
  readonly per: string;
};

/** Everything about one limit. */
export type LimitSpec = {
  /** What is being limited, in a few words. */
  readonly what: string;
  /** The token buckets. Empty when the rule is a ceiling, not a rate. */
  readonly rules: readonly LimitRule[];
  readonly onBreach: BreachAction;
  /** The sentence a person reads. The wait is added on the end. */
  readonly words: string;
  /** Set where the allowance halves after an evasion warning. */
  readonly halvedAfterEvasionWarning?: true;
  /** A ceiling counted elsewhere: where, and by what rule. */
  readonly enforcedElsewhere?: {
    readonly where: string;
    readonly cap?: FixedCap;
  };
};

/* ─────────────────────────────────────────────────────────────────────────────
 * The table — build plan §6.4, product specification §4.4, every row
 * ───────────────────────────────────────────────────────────────────────── */

export const LIMITS = {
  /** Sign up · 5 an hour per address · bot check, then block. */
  sign_up: {
    what: "creating an account",
    rules: [
      {
        window: "hour",
        allowance: { kind: "flat", count: 5 },
        windowSeconds: HOUR,
        keyedBy: "address",
      },
    ],
    onBreach: "bot-check",
    words: "Several accounts have already been created from this connection.",
  },

  /** Send the email code · 3 an hour per email, 10 an hour per address. */
  email_code_send: {
    what: "sending a sign-in code",
    rules: [
      {
        window: "hour_per_email",
        allowance: { kind: "flat", count: 3 },
        windowSeconds: HOUR,
        keyedBy: "email",
      },
      {
        window: "hour_per_address",
        allowance: { kind: "flat", count: 10 },
        windowSeconds: HOUR,
        keyedBy: "address",
      },
    ],
    onBreach: "refuse",
    words: "We have sent enough codes to this address for now.",
  },

  /**
   * Check the email code · 5 tries per code, then the code dies · 30 per five
   * minutes per address. The "code dies" half is the sign-in flow's job: this
   * bucket is what stops a script working through the possibilities.
   */
  email_code_verify: {
    what: "checking a sign-in code",
    rules: [
      {
        window: "per_code",
        allowance: { kind: "flat", count: 5 },
        windowSeconds: 15 * MINUTE,
        keyedBy: "code",
      },
      {
        window: "five_minutes",
        allowance: { kind: "flat", count: 30 },
        windowSeconds: FIVE_MINUTES,
        keyedBy: "address",
      },
    ],
    onBreach: "refuse",
    words: "That code has been tried too many times. Ask for a new one.",
  },

  /** Sign in · 30 per five minutes per address · bot check. */
  sign_in: {
    what: "signing in",
    rules: [
      {
        window: "five_minutes",
        allowance: { kind: "flat", count: 30 },
        windowSeconds: FIVE_MINUTES,
        keyedBy: "address",
      },
    ],
    onBreach: "bot-check",
    words: "There have been a lot of sign-in attempts from this connection.",
  },

  /**
   * Reset a password · 3 an hour per email · refused quietly.
   * The screen says the same thing whether or not the account exists, so the
   * words below never reach a visitor — the page shows its own sentence. They
   * are here for our own logs.
   */
  password_reset: {
    what: "resetting a password",
    rules: [
      {
        window: "hour",
        allowance: { kind: "flat", count: 3 },
        windowSeconds: HOUR,
        keyedBy: "email",
      },
    ],
    onBreach: "quiet",
    words: "A reset link has already been sent to that address.",
  },

  /**
   * Post a listing · 1 · 5 · 20 · unlimited, by trust level.
   * This is a ceiling on how many live listings an account may hold, not a
   * rate — a person who takes one down may put another up. The count comes
   * from the listings themselves, in the posting-checks engine; the numbers
   * live here so there is one place to change them.
   */
  listing_create: {
    what: "posting a listing",
    rules: [],
    onBreach: "refuse",
    words: "You have reached the number of listings your account can hold.",
    enforcedElsewhere: {
      where: "the posting-checks engine counts the account's live listings",
      cap: {
        allowance: { kind: "byTrust", counts: [1, 5, 20, null] },
        per: "account",
      },
    },
  },

  /** Edit a listing · 30 an hour per account. */
  listing_edit: {
    what: "editing a listing",
    rules: [
      {
        window: "hour",
        allowance: { kind: "flat", count: 30 },
        windowSeconds: HOUR,
        keyedBy: "account",
      },
    ],
    onBreach: "refuse",
    words: "That listing has been edited a lot in the last hour.",
  },

  /** Ask for a photo upload link · 60 an hour per account. */
  upload_link: {
    what: "adding photos",
    rules: [
      {
        window: "hour",
        allowance: { kind: "flat", count: 60 },
        windowSeconds: HOUR,
        keyedBy: "account",
      },
    ],
    onBreach: "refuse",
    words: "That is a lot of photos in one hour.",
  },

  /**
   * Start a conversation · 5 · 15 · 40 a day, by trust level.
   * The specification stops at trust level 2. Level 3 keeps the same forty
   * rather than becoming unlimited: "message as many strangers as you like" is
   * exactly what somebody harvesting contacts would want, and no honest person
   * starts a forty-first conversation in a day.
   */
  conversation_start: {
    what: "starting a conversation",
    rules: [
      {
        window: "day",
        allowance: { kind: "byTrust", counts: [5, 15, 40, 40] },
        windowSeconds: DAY,
        keyedBy: "account",
      },
    ],
    onBreach: "bot-check",
    words: "You have started as many conversations as you can today.",
  },

  /**
   * Send a message · 20 an hour and 200 a day · both halved once an evasion
   * warning has been given (build plan §6.3, the evasion ladder).
   */
  message_send: {
    what: "sending a message",
    rules: [
      {
        window: "hour",
        allowance: { kind: "flat", count: 20 },
        windowSeconds: HOUR,
        keyedBy: "account",
      },
      {
        window: "day",
        allowance: { kind: "flat", count: 200 },
        windowSeconds: DAY,
        keyedBy: "account",
      },
    ],
    onBreach: "refuse",
    words: "You have sent a lot of messages just now.",
    halvedAfterEvasionWarning: true,
  },

  /** Apply for a job · 30 a day per account. */
  job_apply: {
    what: "applying for a job",
    rules: [
      {
        window: "day",
        allowance: { kind: "flat", count: 30 },
        windowSeconds: DAY,
        keyedBy: "account",
      },
    ],
    onBreach: "refuse",
    words: "You have sent as many applications as you can today.",
  },

  /**
   * Reveal a contact · 200 a day per account.
   * This is a guard against somebody harvesting numbers in bulk, not a
   * paywall — the words say so, because being told "no" by something that
   * looks like a sales tactic is worse than being told no.
   */
  contact_unlock: {
    what: "revealing a contact",
    rules: [
      {
        window: "day",
        allowance: { kind: "flat", count: 200 },
        windowSeconds: DAY,
        keyedBy: "account",
      },
    ],
    onBreach: "refuse",
    words: "You have revealed a great many contacts today.",
  },

  /** Report something · 10 a day, and one about the same thing per 30 days. */
  report_submit: {
    what: "reporting something",
    rules: [
      {
        window: "day",
        allowance: { kind: "flat", count: 10 },
        windowSeconds: DAY,
        keyedBy: "account",
      },
      {
        window: "per_target_30_days",
        allowance: { kind: "flat", count: 1 },
        windowSeconds: THIRTY_DAYS,
        keyedBy: "target",
      },
    ],
    onBreach: "quiet",
    words: "You have already reported this, and we are looking at it.",
  },

  /** Search · 60 a minute per address · bot check. */
  search: {
    what: "searching",
    rules: [
      {
        window: "minute",
        allowance: { kind: "flat", count: 60 },
        windowSeconds: MINUTE,
        keyedBy: "address",
      },
    ],
    onBreach: "bot-check",
    words: "That is a lot of searches in a minute.",
  },

  /** A listing or job page · about 300 an hour per address · then blocked. */
  detail_view: {
    what: "opening listing pages",
    rules: [
      {
        window: "hour",
        allowance: { kind: "flat", count: 300 },
        windowSeconds: HOUR,
        keyedBy: "address",
      },
    ],
    onBreach: "block-24h",
    words: "That is far more pages than a person opens in an hour.",
  },

  /** Any of our own web addresses · 60 a minute per address. */
  api_route: {
    what: "calling the site's own addresses",
    rules: [
      {
        window: "minute",
        allowance: { kind: "flat", count: 60 },
        windowSeconds: MINUTE,
        keyedBy: "address",
      },
    ],
    onBreach: "bot-check",
    words: "That is a lot of requests in a minute.",
  },

  /** One digest email a day per account. */
  digest_email: {
    what: "the daily digest email",
    rules: [
      {
        window: "day",
        allowance: { kind: "flat", count: 1 },
        windowSeconds: DAY,
        keyedBy: "account",
      },
    ],
    onBreach: "refuse",
    words: "Today's digest has already been sent.",
  },

  /**
   * Push notifications · five devices per account.
   * A ceiling on rows, not a rate: the sixth device replaces the quietest.
   */
  push_devices: {
    what: "devices that receive notifications",
    rules: [],
    onBreach: "refuse",
    words: "You can receive notifications on five devices.",
    enforcedElsewhere: {
      where: "the notification service counts an account's registered devices",
      cap: { allowance: { kind: "flat", count: 5 }, per: "account" },
    },
  },

  /**
   * The payment company's callback.
   * Not a bucket: it is refused unless it carries a signature over the raw
   * body, and a message we have already handled does nothing at all.
   */
  payment_webhook: {
    what: "the payment company's callback",
    rules: [],
    onBreach: "quiet",
    words: "That payment message has already been handled.",
    enforcedElsewhere: {
      where: "the payment callback checks the signature and ignores a repeated event id",
    },
  },

  /**
   * A honeypot listing id.
   * Not a bucket either: one hit is one too many, and the proxy shuts that
   * address out for twenty-four hours before any page is reached.
   */
  honeypot_hit: {
    what: "a trap only a scraper would follow",
    rules: [],
    onBreach: "block-24h",
    words: "This connection is blocked for twenty-four hours.",
    enforcedElsewhere: {
      where: "the proxy blocks the address for twenty-four hours",
    },
  },
} as const satisfies Record<string, LimitSpec>;

/** The name of one of the limits above. */
export type LimitName = keyof typeof LIMITS;

/**
 * Photo rules, which are sizes and counts rather than rates. They belong with
 * the limits because they are read in the same breath (§4.4).
 */
export const PHOTO_LIMITS = {
  /** Photos on one listing, by the poster's trust level. */
  perListing: { kind: "byTrust", counts: [5, 15, 15, 15] } as const satisfies Allowance,
  /** The largest single picture we accept, in megabytes. */
  megabytesEach: 10,
} as const;

/**
 * The nightly tidy-up, named in one place.
 *
 * The database schedules this itself where its own scheduler is available. If
 * it is not, the scheduled web address below calls the same function with the
 * server's own key — the migration explains both. Whoever writes that route
 * reads the name from here rather than typing it again.
 */
export const PRUNE_RATE_LIMITS = {
  /** The database function to call. */
  functionName: "prune_rate_limits",
  /** The fallback address, for hosting platforms without a database scheduler. */
  route: "/api/cron/prune-rate-limits",
  /** When it runs, in UTC. */
  schedule: "03:25 daily",
} as const;

/* ─────────────────────────────────────────────────────────────────────────────
 * Working out an allowance
 * ───────────────────────────────────────────────────────────────────────── */

/** The number allowed at this trust level. `null` means no limit at all. */
export function allowanceFor(
  allowance: Allowance,
  trustLevel: TrustLevel = 0,
): number | null {
  if (allowance.kind === "flat") return allowance.count;
  return allowance.counts[trustLevel];
}

/* ─────────────────────────────────────────────────────────────────────────────
 * The key a bucket is counted against
 * ───────────────────────────────────────────────────────────────────────── */

/**
 * The salt that turns an account id, an email or an address key into something
 * meaningless to anybody who does not have it.
 *
 * It is the same setting the proxy uses for the same purpose, so there is one
 * secret to look after rather than two. Without it we make one up when the
 * server starts: counting still works, it simply starts again after a restart,
 * and the line below says so once.
 */
const keySalt: string = process.env.IP_HASH_SALT ?? randomBytes(32).toString("hex");

if (!process.env.IP_HASH_SALT && process.env.NODE_ENV === "production") {
  console.warn(
    "IP_HASH_SALT is not set. Rate-limit counting is using a stand-in made up when this server started, so every limit resets when a server restarts.",
  );
}

/**
 * Turns "this account, for this bucket" into the 64-character key the database
 * expects.
 *
 * Two reasons it is hashed rather than sent as it is. First, the table would
 * otherwise hold a list of who did what and when, which is more than a counter
 * needs to know. Second — and this is the security half — the database function
 * can be called by a signed-out visitor, because the sign-up screen needs it.
 * If keys were readable, somebody could call it with *your* account id and
 * spend *your* allowance. They cannot work out this key without the salt, which
 * never leaves our server.
 */
export function limitKey(bucket: string, keyedBy: LimitKeyedBy, identity: string): string {
  return createHmac("sha256", keySalt)
    .update(`${bucket}|${keyedBy}|${identity}`)
    .digest("hex");
}

/** The full bucket name, e.g. `message_send.hour`. */
export function bucketName(limit: LimitName, rule: LimitRule): string {
  return `${limit}.${rule.window}`;
}

/* ─────────────────────────────────────────────────────────────────────────────
 * Who is asking
 * ───────────────────────────────────────────────────────────────────────── */

/**
 * Everything a limit might need to know about the person in front of it.
 *
 * Only the parts a limit actually uses need filling in: a limit counted per
 * address needs `addressKey` and nothing else. Anything missing falls back to
 * whatever else identifies them, and in the worst case to one shared bucket —
 * which counts too many people together rather than too few. Wrong in the safe
 * direction, on purpose.
 */
export type LimitSubject = {
  readonly accountId?: string | null;
  /** From `callerKeyFrom(request.headers)` — never a raw address. */
  readonly addressKey?: string | null;
  readonly email?: string | null;
  /** The listing, message or account being acted upon. */
  readonly target?: string | null;
  /** A one-time code, for the "five tries per code" rule. */
  readonly code?: string | null;
  readonly trustLevel?: TrustLevel;
  /** True once this conversation has had a contact-sharing warning. */
  readonly evasionWarned?: boolean;
};

/** What this rule counts against, or `null` when we were told nothing useful. */
function identityFor(rule: LimitRule, subject: LimitSubject): string | null {
  switch (rule.keyedBy) {
    case "account":
      return subject.accountId ?? subject.addressKey ?? null;
    case "address":
      return subject.addressKey ?? null;
    case "email":
      return subject.email?.trim().toLowerCase() || (subject.addressKey ?? null);
    case "target":
      return subject.target
        ? `${subject.accountId ?? subject.addressKey ?? "unkeyed"}|${subject.target}`
        : null;
    case "code":
      return subject.code ?? null;
  }
}

/* ─────────────────────────────────────────────────────────────────────────────
 * What a person is told
 * ───────────────────────────────────────────────────────────────────────── */

/** "in about 20 minutes" — never "in 1187 seconds". */
export function waitInWords(seconds: number): string {
  const wait = Math.max(1, Math.ceil(seconds));
  if (wait < MINUTE) return wait === 1 ? "in a second" : `in ${wait} seconds`;
  if (wait < HOUR) {
    const minutes = Math.ceil(wait / MINUTE);
    return minutes === 1 ? "in about a minute" : `in about ${minutes} minutes`;
  }
  if (wait < DAY) {
    const hours = Math.ceil(wait / HOUR);
    return hours === 1 ? "in about an hour" : `in about ${hours} hours`;
  }
  const days = Math.ceil(wait / DAY);
  return days === 1 ? "in about a day" : `in about ${days} days`;
}

/**
 * A refusal, as a value.
 *
 * Note what it is not: it is not an exception, so nothing above it has to
 * remember to catch anything, and there is no stack trace anywhere near a
 * screen. `message` is the whole sentence, ready to show.
 */
export type RateLimitRefusal = {
  readonly ok: false;
  /**
   * `rate_limited` — they really have done this too often.
   * `limit_check_unavailable` — we could not count, so we said no. A limiter
   * that cannot count must refuse; letting everything through the moment the
   * database hiccups is how a flood gets in.
   */
  readonly reason: "rate_limited" | "limit_check_unavailable";
  readonly limit: LimitName;
  /** What happens on top of the refusal — a bot check, a block, or nothing. */
  readonly action: BreachAction;
  readonly message: string;
  readonly retryAfterSeconds: number;
};

/** True when this answer is a refusal from the rate limiter. */
export function isRateLimited(value: unknown): value is RateLimitRefusal {
  if (typeof value !== "object" || value === null) return false;
  const candidate = value as { ok?: unknown; reason?: unknown };
  return (
    candidate.ok === false &&
    (candidate.reason === "rate_limited" || candidate.reason === "limit_check_unavailable")
  );
}

/** Builds the sentence: what happened, then when to come back. */
function refusalFor(
  limit: LimitName,
  reason: RateLimitRefusal["reason"],
  retryAfterSeconds: number,
): RateLimitRefusal {
  const spec: LimitSpec = LIMITS[limit];
  const message =
    reason === "limit_check_unavailable"
      ? `We could not check that just now. Please try again ${waitInWords(retryAfterSeconds)}.`
      : `${spec.words} Please try again ${waitInWords(retryAfterSeconds)}.`;
  return {
    ok: false,
    reason,
    limit,
    action: spec.onBreach,
    message,
    retryAfterSeconds: Math.max(1, Math.ceil(retryAfterSeconds)),
  };
}

/* ─────────────────────────────────────────────────────────────────────────────
 * Spending a token
 * ───────────────────────────────────────────────────────────────────────── */

/** How long we tell somebody to wait when we could not count at all. */
const UNAVAILABLE_WAIT_SECONDS = 30;

/** Yes, or a refusal with the words already written. */
export type LimitAnswer = { readonly ok: true } | RateLimitRefusal;

/**
 * Ask every bucket behind one limit, and answer as the strictest of them.
 *
 * Worth knowing: when a limit has two buckets — twenty an hour *and* two
 * hundred a day — and the first says yes while the second says no, the first
 * has already spent its token. The person is refused and is one token poorer
 * than they strictly needed to be. We accept that rather than adding a
 * second round trip to put it back: it only happens at the moment somebody is
 * being refused anyway, and erring towards fewer is the safe direction.
 */
export async function consumeLimit(
  limit: LimitName,
  subject: LimitSubject = {},
): Promise<LimitAnswer> {
  const spec: LimitSpec = LIMITS[limit];
  const trustLevel = subject.trustLevel ?? 0;

  for (const rule of spec.rules) {
    const allowed = allowanceFor(rule.allowance, trustLevel);
    // `null` is "unlimited at this trust level" — nothing to count.
    if (allowed === null) continue;

    const allowance =
      spec.halvedAfterEvasionWarning && subject.evasionWarned
        ? Math.max(1, Math.floor(allowed / 2))
        : allowed;

    const bucket = bucketName(limit, rule);
    const identity = identityFor(rule, subject);
    const key = limitKey(bucket, rule.keyedBy, identity ?? "unkeyed");

    let decision: RateDecision;
    try {
      decision = await checkRateLimit(key, {
        bucket,
        allowance,
        windowSeconds: rule.windowSeconds,
      });
    } catch {
      // The limiter itself failed. Refuse, and say so in words a person can
      // act on. The reason why is in our own logs, never on the screen.
      return refusalFor(limit, "limit_check_unavailable", UNAVAILABLE_WAIT_SECONDS);
    }

    if (!decision.allowed) {
      return refusalFor(limit, "rate_limited", decision.retryAfterSeconds);
    }
  }

  return { ok: true };
}

/* ─────────────────────────────────────────────────────────────────────────────
 * The bit that makes forgetting impossible
 * ───────────────────────────────────────────────────────────────────────── */

/**
 * The mark `withLimit()` puts on what it produces.
 *
 * It is declared, never created: there is no such value anywhere at run time,
 * so no other file can make one. That is the whole trick. A `ServerAction` can
 * only come out of `withLimit()`, and every form on the site has to export a
 * `ServerAction`, so an endpoint without a rate limit does not compile.
 */
declare const rateLimitProof: unique symbol;

/** The proof itself, as a type. There is deliberately no value to import. */
export type RateLimitProof = { readonly [rateLimitProof]: LimitName };

/**
 * A server action: something a form may call.
 *
 * Write the type on the export and the compiler does the rest:
 *
 *     export const sendMessage: ServerAction<SendMessageInput, Message> =
 *       withLimit("message_send", (input) => ({ accountId: input.accountId }),
 *         async (input) => { ... });
 *
 * Take `withLimit` away and the plain function no longer fits the type, and
 * the build fails with "property [rateLimitProof] is missing".
 */
export type ServerAction<Input, Output> = ((
  input: Input,
) => Promise<Output | RateLimitRefusal>) &
  RateLimitProof & {
    /** Which limit guards this action. Handy in logs and in tests. */
    readonly limit: LimitName;
  };

/**
 * Wraps one server action in its rate limit.
 *
 * `subjectOf` works out who is asking from the action's own input — usually
 * the signed-in account and the address key the proxy attached. It runs before
 * anything else, and the action's own work does not start until the limiter has
 * said yes.
 */
export function withLimit<Input, Output>(
  limit: LimitName,
  subjectOf: (input: Input) => LimitSubject | Promise<LimitSubject>,
  run: (input: Input) => Promise<Output>,
): ServerAction<Input, Output> {
  const guarded = async (input: Input): Promise<Output | RateLimitRefusal> => {
    const subject = await subjectOf(input);
    const answer = await consumeLimit(limit, subject);
    if (!answer.ok) return answer;
    return run(input);
  };

  // The mark exists only in the types, so there is nothing to attach here.
  // `limit` is a real property, which is what logs and tests read.
  return Object.assign(guarded, { limit }) as ServerAction<Input, Output>;
}

/* ─────────────────────────────────────────────────────────────────────────────
 * The database limiter itself
 * ───────────────────────────────────────────────────────────────────────── */

/** What `consume_token()` hands back, checked rather than trusted. */
const answerSchema = z.object({
  allowed: z.boolean(),
  retry_after_seconds: z.coerce.number().int().nonnegative(),
  tokens_left: z.coerce.number(),
});

/**
 * A function that returns rows comes back as a list of one. Older behaviour
 * hands back the row on its own. Both are accepted, because a limiter that
 * falls over on a shape it did not expect fails every request on the site.
 */
const answersSchema = z.union([answerSchema, z.array(answerSchema).min(1)]);

/** The arguments the database function takes, by name. */
type ConsumeTokenArgs = {
  p_bucket: string;
  p_key: string;
  p_capacity: number;
  p_refill_seconds: number;
  p_cost: number;
};

/**
 * Calling a database function the generated types do not know about yet.
 *
 * `src/server/db/types.ts` lists the functions the database owns, and
 * `consume_token` joins that list when the types are next regenerated. Until
 * then this one narrow description keeps the call honest — the answer is still
 * checked against a schema below, so a wrong shape is caught, not assumed.
 */
type ConsumeTokenCaller = (
  name: "consume_token",
  args: ConsumeTokenArgs,
) => PromiseLike<{ data: unknown; error: { message: string } | null }>;

/** Every attempt costs one token. The database supports more; nothing needs it. */
const ONE_TOKEN = 1;

/**
 * The real limiter: one round trip to the database, one atomic statement
 * inside it.
 *
 * It carries the visitor's own session, which is fine — the counting function
 * runs with the database's own rights and the table itself lets nobody in.
 */
export const databaseRateLimiter: RateLimiter = async (callerKey, budget) => {
  const { getServerDbClient } = await import("@/server/db/client");
  const db = await getServerDbClient();
  const rpc = db.rpc as unknown as ConsumeTokenCaller;

  const { data, error } = await rpc("consume_token", {
    p_bucket: budget.bucket,
    p_key: callerKey,
    p_capacity: budget.allowance,
    p_refill_seconds: budget.windowSeconds,
    p_cost: ONE_TOKEN,
  });

  if (error) {
    throw new Error(`consume_token(${budget.bucket}) failed: ${error.message}`);
  }

  const parsed = answersSchema.safeParse(data);
  if (!parsed.success) {
    throw new Error(`consume_token(${budget.bucket}) answered in a shape we do not recognise`);
  }

  const answer = Array.isArray(parsed.data) ? parsed.data[0]! : parsed.data;

  return answer.allowed
    ? { allowed: true, remaining: Math.max(0, Math.floor(answer.tokens_left)) }
    : { allowed: false, retryAfterSeconds: Math.max(1, answer.retry_after_seconds) };
};

/**
 * Hands the counting over to the database.
 *
 * Called once when the server starts, from `src/instrumentation.ts`. Until it
 * is called, the seat-warmer in `src/server/services/rateLimit.ts` counts in
 * this server's own memory — honest, but one allowance per server.
 */
export function installDatabaseRateLimiter(): void {
  setRateLimiter(databaseRateLimiter);
}
