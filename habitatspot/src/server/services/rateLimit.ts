/**
 * The rate-limit hook the two proxies hang on.
 *
 * Plain English: our own map and address-lookup addresses stand in front of
 * somebody else's free service. If a script hammered them, that free service
 * would rightly block *us*, and every visitor would lose their map. So each
 * proxy asks this file "is this caller allowed another one?" before it passes
 * a request on.
 *
 * This is a **hook**, not the finished limiter. The real counter is a token
 * bucket in the database's `rate_limit` table, reached through
 * `consume_token()` — build plan §6.4, and the ticket that adds it also calls
 * `setRateLimiter()` below to take over. Until then the fallback here counts in
 * this server's own memory, which is honest but partial: with two servers
 * running, a caller gets two allowances. That is written down rather than
 * glossed over, because a limit that silently does less than it claims is
 * worse than no limit at all.
 *
 * The build plan's figure for a route of this kind is 60 requests a minute. A
 * map drags many tiles at once, so the tile proxy asks for its own, larger
 * budget and the address lookup keeps the plan's number.
 */

/** One second, in the milliseconds the clock works in. Written once, here. */
const MILLISECONDS_PER_SECOND = 1000;

/** How many callers we remember at once before forgetting the quietest. */
const MAX_REMEMBERED_CALLERS = 10_000;

/** How much a caller may ask for, and how often. */
export type RateBudget = {
  /** A short name for the thing being limited, e.g. "tiles". Part of the key. */
  bucket: string;
  /** How many requests are allowed in the window. */
  allowance: number;
  /** How long the window is. */
  windowSeconds: number;
};

/** The answer: yes, or no and when to try again. */
export type RateDecision =
  | { allowed: true; remaining: number }
  | { allowed: false; retryAfterSeconds: number };

/** What a limiter has to do. The database version has exactly this shape. */
export type RateLimiter = (
  /** The one-way key the proxy sets, never a raw network address. */
  callerKey: string,
  budget: RateBudget,
) => Promise<RateDecision>;

/** One caller's running count, in this server's memory. */
type Window = { count: number; resetsAt: number };

const windows = new Map<string, Window>();

/**
 * The fallback limiter: a fixed window per caller, per bucket, in memory.
 *
 * Deliberately simple. It is a seat-warmer for the database limiter, and its
 * only job is to make sure the hook is really called from day one, so the day
 * the real limiter arrives it is one line of wiring rather than a new feature.
 */
const inMemoryLimiter: RateLimiter = async (callerKey, budget) => {
  const now = Date.now();
  const key = `${budget.bucket}:${callerKey}`;

  // Forget the oldest entries rather than growing without limit. A busy server
  // would otherwise remember every caller it had ever seen.
  if (windows.size > MAX_REMEMBERED_CALLERS) {
    for (const [existing, window] of windows) {
      if (window.resetsAt <= now) windows.delete(existing);
    }
    if (windows.size > MAX_REMEMBERED_CALLERS) windows.clear();
  }

  const window = windows.get(key);
  if (!window || window.resetsAt <= now) {
    windows.set(key, {
      count: 1,
      resetsAt: now + budget.windowSeconds * MILLISECONDS_PER_SECOND,
    });
    return { allowed: true, remaining: budget.allowance - 1 };
  }

  if (window.count >= budget.allowance) {
    return {
      allowed: false,
      retryAfterSeconds: Math.max(
        1,
        Math.ceil((window.resetsAt - now) / MILLISECONDS_PER_SECOND),
      ),
    };
  }

  window.count += 1;
  return { allowed: true, remaining: budget.allowance - window.count };
};

let limiter: RateLimiter = inMemoryLimiter;

/**
 * Hand the counting over to the real limiter.
 *
 * Called once, from the ticket that adds the database token bucket. Passing
 * nothing puts the in-memory fallback back, which is what the tests use so one
 * test cannot leave a stub behind for the next.
 */
export function setRateLimiter(next?: RateLimiter): void {
  limiter = next ?? inMemoryLimiter;
}

/** Ask whether this caller may have another one. */
export function checkRateLimit(
  callerKey: string,
  budget: RateBudget,
): Promise<RateDecision> {
  return limiter(callerKey, budget);
}

/**
 * The key a proxy counts against.
 *
 * `src/proxy.ts` sets `x-hs-client-key` on every request: a one-way key made
 * from the caller's address, never the address itself. If it is missing — which
 * happens only in a test or a direct call that never went through the proxy —
 * everybody shares one bucket, which errs towards limiting too much rather
 * than too little.
 */
export function callerKeyFrom(headers: Headers): string {
  return headers.get("x-hs-client-key") ?? "unkeyed";
}
