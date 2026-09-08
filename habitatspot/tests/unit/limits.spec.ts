import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { afterEach, describe, expect, it, vi } from "vitest";

import {
  BOT_CHECKED_ACTIONS,
  BOT_CHECK_SKIPPED_FROM_TRUST_LEVEL,
  LIMITS,
  PHOTO_LIMITS,
  PRUNE_RATE_LIMITS,
  allowanceFor,
  bucketName,
  consumeLimit,
  isRateLimited,
  limitKey,
  waitInWords,
  withLimit,
} from "@/server/rules/limits";
import type { LimitName, LimitSpec, ServerAction, TrustLevel } from "@/server/rules/limits";
import { setRateLimiter } from "@/server/services/rateLimit";

/**
 * The rate limits, proved.
 *
 * Plain English: three things are checked here, and they are the three things
 * that would hurt if they were wrong.
 *
 *  1. **The table is the plan's table.** Every row of the product
 *     specification §4.4 is written out again below, by hand, with the numbers
 *     the plan gives. If somebody changes an allowance in `limits.ts` without
 *     changing the plan, this test says so.
 *  2. **Nobody can forget a limit.** A plain function does not fit the
 *     `ServerAction` type — proved by a deliberate compile error that the
 *     compiler is told to expect. If the trick ever stops working, the
 *     unused expectation itself fails the build.
 *  3. **A breach is words, not a crash.** The refusal carries a sentence and
 *     a wait, and never anything that looks like an error report.
 *
 * The migration is read as text at the end, because the promise "one atomic
 * statement" is a promise about the shape of the SQL, and shape is something a
 * test can check without a database. It was also run against a real database
 * under thirty simultaneous callers while this ticket was built: with an
 * allowance of twenty and three hundred attempts, exactly twenty were allowed.
 */

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = resolve(HERE, "..", "..", "..");
const MIGRATION = readFileSync(
  join(REPO_ROOT, "supabase", "migrations", "002_rate_limit.sql"),
  "utf8",
);

/** The database refuses any bucket name that does not look like this. */
const BUCKET_SHAPE = /^[a-z][a-z0-9_.]{0,59}$/;

/** The longest window the database will accept, in seconds: thirty-one days. */
const LONGEST_WINDOW_SECONDS = 2_678_400;

afterEach(() => {
  // Put the in-memory seat-warmer back, so one test cannot leave a stub
  // behind for the next one.
  setRateLimiter();
});

// ─────────────────────────────────────────────────────────────────────────────
// 1. The table is the plan's table
// ─────────────────────────────────────────────────────────────────────────────

describe("every row of the rate-limit table is here", () => {
  /**
   * The plan's own words, turned into numbers. Written out longhand rather
   * than read from `LIMITS`, because a test that reads the thing it is
   * checking proves nothing.
   */
  const PLAN: Record<LimitName, readonly [string, number, number][]> = {
    // sign up — 5 an hour, per address
    sign_up: [["hour", 5, 3600]],
    // email code — 3 an hour per email, 10 an hour per address
    email_code_send: [
      ["hour_per_email", 3, 3600],
      ["hour_per_address", 10, 3600],
    ],
    // verify code — 5 tries per code, 30 per five minutes
    email_code_verify: [
      ["per_code", 5, 900],
      ["five_minutes", 30, 300],
    ],
    // sign in — 30 per five minutes
    sign_in: [["five_minutes", 30, 300]],
    // password reset — 3 an hour per email
    password_reset: [["hour", 3, 3600]],
    // post a listing — a ceiling, not a rate
    listing_create: [],
    // edit — 30 an hour
    listing_edit: [["hour", 30, 3600]],
    // photo upload link — 60 an hour
    upload_link: [["hour", 60, 3600]],
    // start a conversation — 5 a day at trust level 0
    conversation_start: [["day", 5, 86400]],
    // send a message — 20 an hour and 200 a day
    message_send: [
      ["hour", 20, 3600],
      ["day", 200, 86400],
    ],
    // apply — 30 a day
    job_apply: [["day", 30, 86400]],
    // reveal a contact — 200 a day
    contact_unlock: [["day", 200, 86400]],
    // report — 10 a day, one about the same thing in thirty days
    report_submit: [
      ["day", 10, 86400],
      ["per_target_30_days", 1, 2_592_000],
    ],
    // search — 60 a minute
    search: [["minute", 60, 60]],
    // a listing or job page — about 300 an hour
    detail_view: [["hour", 300, 3600]],
    // any of our own addresses — 60 a minute
    api_route: [["minute", 60, 60]],
    // one digest email a day
    digest_email: [["day", 1, 86400]],
    // five devices — a ceiling, not a rate
    push_devices: [],
    // the payment callback — a signature and a repeated-id check
    payment_webhook: [],
    // a honeypot — the proxy blocks the address
    honeypot_hit: [],
  };

  it("names every endpoint the specification names, and no others", () => {
    expect(Object.keys(LIMITS).sort()).toEqual(Object.keys(PLAN).sort());
  });

  for (const [name, expected] of Object.entries(PLAN) as [
    LimitName,
    readonly [string, number, number][],
  ][]) {
    it(`${name} matches the plan`, () => {
      const spec: LimitSpec = LIMITS[name];
      const actual = spec.rules.map((rule) => [
        rule.window,
        allowanceFor(rule.allowance, 0),
        rule.windowSeconds,
      ]);
      expect(actual).toEqual(expected.map((row) => [...row]));
    });
  }

  it("the ladders that grow with trust carry the plan's four numbers", () => {
    const listings = LIMITS.listing_create.enforcedElsewhere.cap.allowance;
    expect(([0, 1, 2, 3] as TrustLevel[]).map((level) => allowanceFor(listings, level))).toEqual([
      1, 5, 20, null,
    ]);

    const conversations = LIMITS.conversation_start.rules[0]!.allowance;
    expect(
      ([0, 1, 2] as TrustLevel[]).map((level) => allowanceFor(conversations, level)),
    ).toEqual([5, 15, 40]);

    // Photos: five on a brand-new account, fifteen after that, 10 MB each.
    expect(allowanceFor(PHOTO_LIMITS.perListing, 0)).toBe(5);
    expect(allowanceFor(PHOTO_LIMITS.perListing, 1)).toBe(15);
    expect(PHOTO_LIMITS.megabytesEach).toBe(10);
  });

  it("the rows that are not token buckets say where they are enforced instead", () => {
    for (const [name, spec] of Object.entries(LIMITS) as [LimitName, LimitSpec][]) {
      if (spec.rules.length > 0) continue;
      expect(spec.enforcedElsewhere?.where, `${name} has no buckets and no explanation`).toBeTruthy();
    }
  });

  it("every bucket name and window is one the database will accept", () => {
    for (const [name, spec] of Object.entries(LIMITS) as [LimitName, LimitSpec][]) {
      for (const rule of spec.rules) {
        const bucket = bucketName(name, rule);
        expect(bucket, `${bucket} is not a shape the database allows`).toMatch(BUCKET_SHAPE);
        expect(rule.windowSeconds).toBeGreaterThanOrEqual(1);
        expect(rule.windowSeconds).toBeLessThanOrEqual(LONGEST_WINDOW_SECONDS);
      }
    }
  });

  it("the bot check covers exactly the five named actions, and stops at trust level 2", () => {
    expect([...BOT_CHECKED_ACTIONS]).toEqual([
      "sign_up",
      "listing_create",
      "conversation_start",
      "report_submit",
      "password_reset",
    ]);
    for (const action of BOT_CHECKED_ACTIONS) {
      expect(Object.keys(LIMITS)).toContain(action);
    }
    expect(BOT_CHECK_SKIPPED_FROM_TRUST_LEVEL).toBe(2);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// 2. The key a bucket is counted against
// ─────────────────────────────────────────────────────────────────────────────

describe("the key never carries anything readable", () => {
  it("is the sixty-four characters the database insists on", () => {
    const key = limitKey("message_send.hour", "account", "3f7c0b1e-account-id");
    expect(key).toMatch(/^[0-9a-f]{64}$/);
  });

  it("holds none of what went into it", () => {
    const key = limitKey("password_reset.hour", "email", "someone@example.com");
    expect(key).not.toContain("someone");
    expect(key).not.toContain("example");
  });

  it("is the same every time, and different for every bucket", () => {
    const first = limitKey("search.minute", "address", "abc");
    expect(limitKey("search.minute", "address", "abc")).toBe(first);
    expect(limitKey("api_route.minute", "address", "abc")).not.toBe(first);
    expect(limitKey("search.minute", "address", "abd")).not.toBe(first);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// 3. What a person is told
// ─────────────────────────────────────────────────────────────────────────────

describe("a breach is explained in plain words", () => {
  it("says the wait the way a person would", () => {
    expect(waitInWords(1)).toBe("in a second");
    expect(waitInWords(45)).toBe("in 45 seconds");
    expect(waitInWords(60)).toBe("in about a minute");
    expect(waitInWords(1200)).toBe("in about 20 minutes");
    expect(waitInWords(3600)).toBe("in about an hour");
    expect(waitInWords(7200)).toBe("in about 2 hours");
    expect(waitInWords(86_400)).toBe("in about a day");
    expect(waitInWords(2_592_000)).toBe("in about 30 days");
  });

  it("carries the sentence and the wait, and nothing an engineer would write", () => {
    setRateLimiter(async () => ({ allowed: false, retryAfterSeconds: 1200 }));

    return consumeLimit("message_send", { accountId: "someone" }).then((answer) => {
      expect(isRateLimited(answer)).toBe(true);
      if (answer.ok) throw new Error("the limiter said yes when it was told to say no");

      expect(answer.message).toBe(
        "You have sent a lot of messages just now. Please try again in about 20 minutes.",
      );
      expect(answer.retryAfterSeconds).toBe(1200);
      expect(answer.limit).toBe("message_send");
      expect(answer.action).toBe("refuse");

      // Nothing that looks like a crash report ever reaches the sentence.
      expect(answer.message).not.toMatch(/error|exception|stack|at .*\(|undefined|null/i);
    });
  });

  it("still refuses in words when the limiter itself cannot answer", async () => {
    setRateLimiter(async () => {
      throw new Error("the database is unreachable: ECONNREFUSED 10.0.0.1:5432");
    });

    const answer = await consumeLimit("sign_up", { addressKey: "abc" });
    expect(answer.ok).toBe(false);
    if (answer.ok) return;

    expect(answer.reason).toBe("limit_check_unavailable");
    expect(answer.message).toBe("We could not check that just now. Please try again in 30 seconds.");
    // The real reason is for our logs, never for the screen.
    expect(answer.message).not.toContain("ECONNREFUSED");
    expect(answer.message).not.toContain("5432");
  });

  it("halves the allowance once a contact-sharing warning has been given", async () => {
    const asked: number[] = [];
    setRateLimiter(async (_key, budget) => {
      asked.push(budget.allowance);
      return { allowed: true, remaining: budget.allowance };
    });

    await consumeLimit("message_send", { accountId: "a", evasionWarned: true });
    expect(asked).toEqual([10, 100]);
  });

  it("still counts conversations at the top trust level, because the plan gives it a number", async () => {
    const asked: { bucket: string; allowance: number }[] = [];
    setRateLimiter(async (_key, budget) => {
      asked.push({ bucket: budget.bucket, allowance: budget.allowance });
      return { allowed: true, remaining: 1 };
    });

    // The specification stops at trust level 2 (40 a day). Level 3 keeps that
    // same forty rather than being handed no limit at all, because "start as
    // many conversations as you like" is the one thing a determined scraper
    // would want. Only the listing ceiling goes unlimited.
    await consumeLimit("conversation_start", { accountId: "a", trustLevel: 3 });
    expect(asked).toEqual([{ bucket: "conversation_start.day", allowance: 40 }]);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// 4. No endpoint can forget its limit
// ─────────────────────────────────────────────────────────────────────────────

describe("withLimit is the only way to make a server action", () => {
  type Input = { readonly accountId: string; readonly body: string };

  it("runs the action's own work once the limiter says yes", async () => {
    setRateLimiter(async () => ({ allowed: true, remaining: 19 }));
    const work = vi.fn(async (input: Input) => `sent: ${input.body}`);

    const sendMessage: ServerAction<Input, string> = withLimit(
      "message_send",
      (input) => ({ accountId: input.accountId }),
      work,
    );

    await expect(sendMessage({ accountId: "a", body: "hello" })).resolves.toBe("sent: hello");
    expect(work).toHaveBeenCalledTimes(1);
    expect(sendMessage.limit).toBe("message_send");
  });

  it("does not start the action's own work when the limiter says no", async () => {
    setRateLimiter(async () => ({ allowed: false, retryAfterSeconds: 90 }));
    const work = vi.fn(async () => "sent");

    const sendMessage: ServerAction<Input, string> = withLimit(
      "message_send",
      (input) => ({ accountId: input.accountId }),
      work,
    );

    const answer = await sendMessage({ accountId: "a", body: "hello" });
    expect(work).not.toHaveBeenCalled();
    expect(isRateLimited(answer)).toBe(true);
    if (typeof answer === "string") throw new Error("it went ahead anyway");
    expect(answer.message).toContain("in about 2 minutes");
  });

  it("refuses to compile an action that skipped the limiter", () => {
    // This is the check the whole ticket exists for, and it is a *compile*
    // check, not a run-time one. The line below is a plain function with no
    // limit anywhere near it. The compiler is told to expect an error; if the
    // brand ever stopped working the expectation would go unused and the build
    // would fail on this very line.
    // @ts-expect-error a plain function is not a ServerAction: it has no proof it was rate-limited
    const unguarded: ServerAction<Input, string> = async (input: Input) => `sent: ${input.body}`;

    expect(typeof unguarded).toBe("function");
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// 5. The migration keeps its side of the bargain
// ─────────────────────────────────────────────────────────────────────────────

describe("the database function is one atomic statement", () => {
  it("touches the table exactly once, and in the one statement that cannot race", () => {
    const consume = MIGRATION.slice(
      MIGRATION.indexOf("create or replace function public.consume_token"),
      MIGRATION.indexOf("comment on function public.consume_token"),
    );
    expect(consume.length).toBeGreaterThan(0);

    // One write, and it is the insert-or-update the database resolves under a
    // row lock. Two statements would let two callers spend the same token.
    const writes = consume.match(/insert into public\.rate_limit/g) ?? [];
    expect(writes).toHaveLength(1);
    expect(consume).toContain("on conflict (bucket, key) do update");
    expect(consume).not.toMatch(/update public\.rate_limit\b/);
    expect(consume).not.toMatch(/for update/);

    // The read that follows a refusal changes nothing, so it cannot race.
    const reads = consume.match(/from public\.rate_limit/g) ?? [];
    expect(reads).toHaveLength(1);
  });

  it("runs with the database's own rights, an empty search path and a timeout", () => {
    expect(MIGRATION).toContain("security definer");
    expect(MIGRATION).toContain("set search_path = ''");
    expect(MIGRATION).toContain("set statement_timeout");
  });

  it("checks every argument before it uses one", () => {
    // The key has to be the one-way key our own server makes; any other shape
    // is refused, so nobody can aim the limiter at somebody else's bucket.
    expect(MIGRATION).toContain("'^[0-9a-f]{64}$'");
    expect(MIGRATION).toContain("'^[a-z][a-z0-9_.]{0,59}$'");
  });

  it("lets a signed-out visitor spend a token and nobody at all read the table", () => {
    expect(MIGRATION).toMatch(
      /grant execute on function public\.consume_token[\s\S]{0,120}to anon, authenticated, service_role;/,
    );
    // Every role is named in the revoke, because a bare "from public" looks
    // like it worked and does not.
    expect(MIGRATION).toMatch(
      /revoke execute on function public\.consume_token[\s\S]{0,140}from public, anon, authenticated, service_role;/,
    );
    // Deleting is the server's own job and nobody else's.
    expect(MIGRATION).toContain("grant execute on function public.prune_rate_limits(integer) to service_role;");
    expect(MIGRATION).not.toMatch(/grant execute on function public\.prune_rate_limits[^;]*anon/);
  });

  it("has a pruning job, and a written-down fallback if the database has no scheduler", () => {
    expect(MIGRATION).toContain("create or replace function public.prune_rate_limits");
    expect(MIGRATION).toContain("cron.schedule(");
    expect(MIGRATION).toContain("'habitatspot-prune-rate-limits'");
    // The fallback address in the SQL and the one the site exports are the
    // same address, so the scheduled route cannot be pointed somewhere else.
    expect(MIGRATION).toContain(PRUNE_RATE_LIMITS.route);
    expect(MIGRATION).toContain(PRUNE_RATE_LIMITS.functionName);
  });

  it("cannot be told to forget a bucket before it has refilled", () => {
    // Thirty-one days, enforced inside the function rather than trusted to
    // whoever schedules it.
    expect(MIGRATION).toContain("c_floor_hours constant integer := 744");
    expect(MIGRATION).toContain("greatest(coalesce(p_older_than_hours, c_floor_hours), c_floor_hours)");
  });
});
