import { getErrorCaptureService } from "./errorCapture";
import { isUpstreamError } from "./http";
import { isServiceNotConfigured } from "./config";
import { callerKeyFrom, checkRateLimit } from "./rateLimit";
import type { RateBudget } from "./rateLimit";

/**
 * The shared behaviour of our two first-party proxies.
 *
 * Plain English: `/api/tiles/...` and `/api/geocode` both stand in front of
 * somebody else's service. They both need the same four things, and writing
 * them twice is how the two slowly stop agreeing:
 *
 *  1. a rate-limit check before anything is passed on;
 *  2. cache headers, so the same map square is not fetched twice;
 *  3. an answer that never quotes the other service's own error wording back
 *     at a visitor;
 *  4. a scrubbed note in our own error log when something breaks.
 *
 * So both of them use this file.
 */

/** One minute, in seconds. Written once so the budgets below read plainly. */
const ONE_MINUTE = 60;

/** One hour and one day, in seconds, for the cache headers. */
const ONE_HOUR = 60 * 60;
const ONE_DAY = 24 * ONE_HOUR;
const ONE_WEEK = 7 * ONE_DAY;

/**
 * How often one caller may ask for map squares.
 *
 * The build plan's figure for an ordinary address of ours is 60 a minute. A map
 * is different: opening one view drags in dozens of squares at once, and a
 * person who pans about pulls dozens more. So the tile route gets its own,
 * larger budget — still low enough that a script cannot get us blocked by the
 * free service we sit in front of.
 */
export const TILE_BUDGET: RateBudget = {
  bucket: "tiles",
  allowance: 300,
  windowSeconds: ONE_MINUTE,
};

/** Address lookup keeps the plan's ordinary figure: one search per typed word. */
export const GEOCODE_BUDGET: RateBudget = {
  bucket: "geocode",
  allowance: 60,
  windowSeconds: ONE_MINUTE,
};

/** How long each kind of answer may be kept. */
export const CACHE_SECONDS = {
  /** A map square almost never changes, so it is kept for a long time. */
  tile: { browser: ONE_DAY, shared: ONE_WEEK, staleWhileRevalidate: ONE_DAY },
  /** The style document changes when the map's design does. */
  style: { browser: ONE_HOUR, shared: ONE_DAY, staleWhileRevalidate: ONE_HOUR },
  /** A place search: cached briefly, so retyping the same street is free. */
  search: { browser: 0, shared: ONE_HOUR, staleWhileRevalidate: ONE_HOUR },
} as const;

/** Builds the one cache header both proxies use. */
export function cacheHeader(kind: keyof typeof CACHE_SECONDS): string {
  const { browser, shared, staleWhileRevalidate } = CACHE_SECONDS[kind];
  return [
    "public",
    `max-age=${browser}`,
    `s-maxage=${shared}`,
    `stale-while-revalidate=${staleWhileRevalidate}`,
  ].join(", ");
}

/**
 * Our own refusal, in the shape the rest of the site uses.
 *
 * One code a page can branch on, one sentence in plain English, and nothing
 * from the other service's own answer. `too_busy` carries `Retry-After`, so a
 * well-behaved caller backs off without being told twice.
 */
export function proxyRefusal(
  code: "bad_request" | "too_busy" | "not_set_up" | "upstream_failed" | "upstream_slow",
  message: string,
  options: { status: number; retryAfterSeconds?: number } = { status: 400 },
): Response {
  const headers: Record<string, string> = {
    "content-type": "application/json; charset=utf-8",
    // A refusal is about this caller at this moment; it must never be cached
    // and served to somebody else.
    "cache-control": "no-store",
  };
  if (options.retryAfterSeconds !== undefined) {
    headers["retry-after"] = String(options.retryAfterSeconds);
  }

  return new Response(JSON.stringify({ error: { code, message } }), {
    status: options.status,
    headers,
  });
}

/**
 * The rate-limit check both proxies start with.
 *
 * Returns `null` when the caller may carry on, or the finished refusal when
 * they may not — so the route handler reads as one `if`.
 */
export async function refuseIfOverLimit(
  request: Request,
  budget: RateBudget,
): Promise<Response | null> {
  const decision = await checkRateLimit(callerKeyFrom(request.headers), budget);
  if (decision.allowed) return null;

  return proxyRefusal(
    "too_busy",
    `That is more requests than we allow in a minute. Try again in ${decision.retryAfterSeconds} seconds.`,
    { status: 429, retryAfterSeconds: decision.retryAfterSeconds },
  );
}

/**
 * Turns anything that went wrong into an answer a visitor may see.
 *
 * The rule: we say what happened in our own words and record the details in our
 * own log. The other service's wording is never passed on, because it is not
 * ours to show and can carry the request we sent them.
 */
export async function proxyFailure(where: string, error: unknown): Promise<Response> {
  await getErrorCaptureService().capture({ where, error });

  if (isServiceNotConfigured(error)) {
    return proxyRefusal(
      "not_set_up",
      "That part of the site is not switched on yet. Nothing you did caused this.",
      { status: 503 },
    );
  }

  if (isUpstreamError(error)) {
    if (error.status === 400) {
      return proxyRefusal("bad_request", "That is not something we can look up.", {
        status: 400,
      });
    }
    if (error.timedOut) {
      return proxyRefusal(
        "upstream_slow",
        "The map service is taking too long. Try again in a moment.",
        { status: 504 },
      );
    }
    return proxyRefusal(
      "upstream_failed",
      "We could not reach the service behind this. Try again in a moment.",
      { status: 502 },
    );
  }

  return proxyRefusal("upstream_failed", "Something went wrong at our end.", {
    status: 500,
  });
}
