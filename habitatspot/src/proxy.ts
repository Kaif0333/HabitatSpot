import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";

import {
  REGION_COOKIES,
  REGION_HEADERS,
  countryFromHeaders,
  regionFromCookies,
  resolveRegion,
} from "@/lib/region";

/**
 * The proxy — the one piece of code that runs before every single page.
 *
 * Plain English: think of it as the doorman. Every request to the site walks
 * past this file first, so it must be quick and it must never need to ask the
 * database anything. It does five small jobs and then gets out of the way:
 *
 *   1. **Region.** Reads the country the hosting platform attached to the
 *      request and remembers a sensible currency and unit default for it.
 *      Anything the visitor picked by hand always wins.
 *   2. **Safety headers.** Sends the content-security policy with a fresh
 *      random value ("a nonce") on every request, so an injected script has
 *      nothing to copy.
 *   3. **A courtesy redirect.** Somebody signed out who asks for the dashboard
 *      is sent to the sign-in page immediately, instead of watching a page load
 *      and then bounce. This is a *courtesy only* — the real "is this person
 *      allowed?" check lives in the data layer and runs on every read.
 *   4. **Coarse gate-keeping.** Attaches a one-way key made from the visitor's
 *      address so the rate limiter has something stable to count, and blocks
 *      anybody who trips a honeypot for twenty-four hours.
 *   5. **The workbench.** The design and export sheets answer a real "not
 *      found" on the live site, while staying open on preview builds.
 *
 * Note the file name. In this framework version this file is `proxy.ts`, not
 * `middleware.ts`, the exported function is `proxy`, and it runs in Node — the
 * edge runtime is not available here and setting one is an error.
 *
 * Two things that are deliberately *not* here: any database call (see above),
 * and the headers that are the same on every response — those live in
 * `next.config.ts`, so they are still sent for files this file never sees.
 */

/* ─────────────────────────────────────────────────────────────────────────────
 * Settings
 * ───────────────────────────────────────────────────────────────────────── */

/** How long a honeypot hit locks somebody out. Twenty-four hours, in seconds. */
const HONEYPOT_BLOCK_SECONDS = 24 * 60 * 60;

/** How long the region defaults are remembered. One year, in seconds. */
const REGION_COOKIE_SECONDS = 365 * 24 * 60 * 60;

/** The cookie that carries a honeypot block. Signed, so it cannot be forged. */
const GATE_COOKIE = "hs_gate";

/** The one-way key the rate limiter counts against. Never the raw address. */
const CLIENT_KEY_HEADER = "x-hs-client-key";

/** Where the per-request random value is handed to the page that renders. */
const NONCE_HEADER = "x-nonce";

/**
 * Pages that need somebody signed in. A visit without a session is sent to the
 * sign-in page and brought back afterwards.
 *
 * This list is a convenience, not a security boundary. Every one of these pages
 * checks the session again in `src/server/dal/`, on every read, because a check
 * here alone can be bypassed by a route this list forgets.
 */
const SIGNED_IN_PREFIXES = [
  "/me",
  "/chat",
  "/notifications",
  "/dashboard",
  "/listings",
  "/leads",
  "/spotlight",
  "/premium",
  "/analytics",
  "/company",
] as const;

/**
 * The admin console. Anyone without an admin session gets "not found", never
 * "not allowed" — a "not allowed" would confirm the console exists (build plan
 * §6.2). The real admin check is in the data layer, as everywhere else.
 */
const ADMIN_PREFIX = "/admin";

/**
 * The workbench: the design and export sheets we use to make artwork. They are
 * useful on a preview build and have no business being on the live site, so on
 * production they answer a real "not found" like any other missing page.
 *
 * This list must name every page in the `src/app/(export)/` group. It cannot be
 * worked out automatically, because a bracketed group name never appears in the
 * address — so when a sheet is added there, add it here as well. The pages guard
 * themselves too; this is the cheaper, earlier of the two guards, and having
 * both means forgetting one is not a leak.
 */
const WORKBENCH_PREFIXES = [
  "/tokens",
  "/gallery",
  "/og-export",
  "/icon-export",
  "/spot-export",
  "/motion",
  "/primitives",
  "/search-bar",
  "/sections",
] as const;

/**
 * Where a refusal is sent. Nothing on the site answers this address, which is
 * the whole point: the framework then produces a genuine 404 with our own 404
 * page inside it. See the note on `notFound()` below for why it has two pieces.
 */
export const NOT_FOUND_PATH = "/_hs/not-found";

/**
 * Every first piece of an address the site actually answers.
 *
 * Plain English: the three modes share one set of pages, and the mode is the
 * first piece of the address. As far as the framework is concerned that piece
 * can be any word, so `/holidays` quietly renders as a mode — the visitor is
 * shown "page not found" but the answer itself still says 200, which is wrong
 * for search engines and wrong for anything counting broken links. So the first
 * piece is checked here, before a single byte is sent, and anything not on this
 * list is refused properly.
 *
 * The list holds four kinds of thing: the three modes; every folder in
 * `src/app/` that becomes a top-level page; the few sign-in-gated prefixes the
 * page tree has not caught up with yet; and the folders in `public/` that the
 * matcher at the foot of this file does not already skip. Anything with a full
 * stop in it — `favicon.ico`, `sitemap.xml`, `logo.svg` — is let through
 * without being listed, because those are files rather than pages.
 *
 * `tests/proxy-not-found.spec.ts` fails the build if a page or a public folder
 * is added without being added here, so this list cannot quietly rot.
 */
export const KNOWN_FIRST_SEGMENTS: ReadonlySet<string> = new Set([
  // The three modes. Written out rather than imported so this file still pulls
  // in nothing at all; the test named above checks they match the registry.
  "stay",
  "buy",
  "jobs",
  // Pages in src/app/
  "about",
  "admin",
  "api",
  "chat",
  "contact",
  "dashboard",
  "forgot-password",
  "gallery",
  "help",
  "how-it-works",
  "icon-export",
  "legal",
  "login",
  "me",
  "motion",
  "notifications",
  "offline",
  "og-export",
  "pricing",
  "primitives",
  "region",
  "reset-password",
  "search-bar",
  "sections",
  "signup",
  "spot-export",
  "tokens",
  "trust",
  "verify-email",
  // Sign-in-gated prefixes that live under /dashboard today. They are named in
  // SIGNED_IN_PREFIXES above, so a visit has to reach the sign-in redirect
  // rather than be refused here.
  "analytics",
  "company",
  "leads",
  "listings",
  "premium",
  "spotlight",
  // The machine-readable files the site builds for itself. They are folders in
  // src/app/ with a full stop in the name, so they are named here even though
  // the check below lets anything with a full stop through untouched.
  "sitemap.xml",
  "sitemap-static.xml",
  "indexnow-key.txt",
  // Files we ship in public/ that the matcher does not already skip.
  "assets",
  "map",
  "media",
  "vendor",
  // The framework's own output, and our own refusal address.
  "_next",
  "_hs",
]);

/**
 * The six legal documents, by the word that appears in the address.
 *
 * Kept as plain words here so this file still imports nothing. The test named
 * above checks them against the real list in `src/content/legal`.
 */
export const KNOWN_LEGAL_DOCS: ReadonlySet<string> = new Set([
  "terms",
  "privacy",
  "community-rules",
  "cookies",
  "refunds",
  "accessibility",
]);

/** The first piece of an address, or an empty string for the front door. */
function firstSegment(pathname: string): string {
  return pathname.split("/")[1] ?? "";
}

/**
 * Honeypot listing and job ids.
 *
 * Plain English: these ids are linked from a corner of the site no person ever
 * sees, and they are listed as "do not visit" in `robots.txt`. A well-behaved
 * search engine never asks for them. Anything that does is scraping us, so it
 * is locked out for a day.
 *
 * HS-054 replaces this hard-coded list with `src/server/security/honeypot.ts`
 * and adds the same ids to `robots.txt`. Until it does, the list lives here so
 * the trap is armed from day one.
 */
const HONEYPOT_IDS = new Set([
  "hp-0000000000",
  "hp-1111111111",
  "hp-2222222222",
]);

/** Whole addresses that only an automated crawler would ever ask for. */
const HONEYPOT_PATHS = new Set([
  "/stay/listing/hp-0000000000",
  "/buy/listing/hp-1111111111",
  "/jobs/job/hp-2222222222",
]);

/* ─────────────────────────────────────────────────────────────────────────────
 * Small helpers
 * ───────────────────────────────────────────────────────────────────────── */

/**
 * Which kind of deployment is this?
 *
 * The hosting platform sets `VERCEL_ENV` to production, preview or development.
 * When it is missing we fall back to the build type, and we treat "not obviously
 * a preview" as production — the safe direction, because it hides the workbench
 * rather than exposing it.
 */
function deploymentEnv(): "production" | "preview" | "development" {
  const fromPlatform = process.env.VERCEL_ENV;
  if (fromPlatform === "production" || fromPlatform === "preview" || fromPlatform === "development") {
    return fromPlatform;
  }
  return process.env.NODE_ENV === "production" ? "production" : "development";
}

/**
 * The secret used to sign the block cookie and to salt the address hash.
 *
 * Set `IP_HASH_SALT` in the hosting project so the key is the same on every
 * server and survives a restart. Without it we make one up per process: the
 * visitor's address is still never stored in the clear, the rate limiter's
 * counting simply resets when a server restarts.
 */
const gateSecret: string = process.env.IP_HASH_SALT ?? randomBytes(32).toString("hex");

// Said once when a server starts, never per request. If this line appears in
// the live logs, add `IP_HASH_SALT` to the hosting project's settings.
if (!process.env.IP_HASH_SALT && process.env.NODE_ENV === "production") {
  console.warn(
    "IP_HASH_SALT is not set. The proxy is using a stand-in made up when this server started, so per-address counting resets on every restart.",
  );
}

/**
 * The visitor's address, as the platform in front of us reports it.
 *
 * The platform overwrites these headers on the way in, so a browser cannot put
 * a false address in one. We still never keep the value — see `clientKeyFor`.
 */
function clientAddress(request: NextRequest): string {
  const headers = request.headers;
  const direct =
    headers.get("x-vercel-forwarded-for") ??
    headers.get("cf-connecting-ip") ??
    headers.get("x-real-ip");
  if (direct) return direct.trim();

  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]?.trim() ?? "";
  return "";
}

/**
 * A short one-way key made from the visitor's address.
 *
 * The rate limiter needs something stable to count per visitor. It must not be
 * the address itself: an address is personal data and we do not keep it. A
 * salted hash cannot be turned back into an address, but it is the same key
 * every time the same visitor returns, which is all the counting needs.
 */
function clientKeyFor(request: NextRequest): string {
  const address = clientAddress(request);
  if (!address) return "anon";
  return createHash("sha256").update(`${gateSecret}:${address}`).digest("base64url").slice(0, 32);
}

/** Signs a block so nobody can hand themselves an unblocked cookie. */
function signGate(clientKey: string, expiresAt: number): string {
  return createHmac("sha256", gateSecret).update(`${clientKey}.${expiresAt}`).digest("base64url");
}

/** Compares two signatures without leaking, through timing, how much matched. */
function signaturesMatch(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  if (left.length !== right.length) return false;
  return timingSafeEqual(left, right);
}

/**
 * Is this visitor currently locked out?
 *
 * Two things have to hold: the cookie has not expired, and its signature was
 * made by us for this visitor. Either one failing means "not blocked", so a
 * tampered cookie simply does nothing.
 */
function isGated(request: NextRequest, clientKey: string): boolean {
  const raw = request.cookies.get(GATE_COOKIE)?.value;
  if (!raw) return false;

  const [expiresRaw, signature] = raw.split(".");
  if (!expiresRaw || !signature) return false;

  const expiresAt = Number(expiresRaw);
  if (!Number.isFinite(expiresAt) || expiresAt <= nowSeconds()) return false;

  return signaturesMatch(signature, signGate(clientKey, expiresAt));
}

/** The current time in whole seconds, which is the unit every expiry uses. */
function nowSeconds(): number {
  return Math.floor(Date.now() / 1000);
}

/** Does the address start with this whole segment? `/dashboards` is not `/dashboard`. */
function startsWithSegment(pathname: string, prefix: string): boolean {
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

/**
 * Has this request walked into a honeypot?
 *
 * Two ways to trip it: asking for one of the trap addresses outright, or asking
 * for a listing or job whose id is one of the trap ids.
 */
function isHoneypot(pathname: string): boolean {
  if (HONEYPOT_PATHS.has(pathname)) return true;

  const parts = pathname.split("/").filter(Boolean);
  const last = parts[parts.length - 1];
  const kind = parts[parts.length - 2];
  if (!last || (kind !== "listing" && kind !== "job")) return false;

  return HONEYPOT_IDS.has(last);
}

/**
 * Does this look like a search engine or an answer engine?
 *
 * We allow every reputable crawler, training bots included (founder decision,
 * 2 September). We check for one reason only: a crawler must never be sent
 * somewhere else. The home page has to render the chooser for a crawler exactly
 * as it does for a person, or what gets indexed is a redirect.
 *
 * This is not a security check and is not used as one — a name in a header is
 * trivially copied. Abusive crawlers are blocked at the firewall, not here.
 */
function looksLikeCrawler(userAgent: string): boolean {
  if (!userAgent) return false;
  // Deliberately generic. Every crawler we care about — search engines, answer
  // engines and link-preview fetchers — says one of these words in its name, so
  // there is no list of company names here to go out of date.
  return /bot\b|bot\/|crawl|spider|slurp|scraper|fetcher|archiver|preview|link ?check|feedparser|monitoring|facebookexternalhit|embedly|whatsapp|telegram|discord/i.test(
    userAgent,
  );
}

/** Does this request carry any sign of a sign-in session at all? */
function hasSessionCookie(request: NextRequest): boolean {
  return request.cookies
    .getAll()
    .some((cookie) => cookie.name.startsWith("sb-") && cookie.name.includes("-auth-token"));
}

/* ─────────────────────────────────────────────────────────────────────────────
 * The content-security policy
 * ───────────────────────────────────────────────────────────────────────── */

/**
 * Our own file store, taken from the one setting that names it. Pictures and
 * the live-chat connection are the only outside addresses the browser may use.
 */
const storageOrigin: string | null = (() => {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!url) return null;
  try {
    return new URL(url).origin;
  } catch {
    return null;
  }
})();

/** The same address as a live-chat connection (`wss://…` instead of `https://…`). */
const storageSocket: string | null = storageOrigin ? storageOrigin.replace(/^https:/, "wss:") : null;

/**
 * The policy, built fresh for each request.
 *
 * ── A word about the script rule, because it is the one real compromise here ──
 *
 * The obvious way to lock down scripts is a "nonce": a fresh random value this
 * file invents per request that every script on the page has to quote. Anything
 * injected by an attacker cannot quote a value it has never seen, so it does not
 * run.
 *
 * It does not work on this site, and that was measured rather than assumed.
 * Pages here are **pre-built** (the newer caching model, build plan §3.3): the
 * HTML — including the framework's own small inline scripts and our own
 * before-paint script — is written at build time, long before this request and
 * its random value existed. A browser that sees a random value in the policy
 * stops trusting every inline script that does not quote it, which is all of
 * them. Loading a pre-built page with such a policy blocked nine inline scripts
 * and the page never came alive.
 *
 * So `script-src` allows scripts from our own domain plus the inline scripts our
 * own build wrote, and nothing else. That still blocks the attack that matters
 * most — a script pulled in from somebody else's domain — and the rest of this
 * policy closes the doors an injected script would want next: it cannot send
 * anything anywhere except back to us (`connect-src`), it cannot post a form
 * anywhere else (`form-action`), it cannot rewrite where relative links point
 * (`base-uri`), it cannot open a plug-in (`object-src`), and nobody can hide our
 * page inside theirs (`frame-ancestors`).
 *
 * How to close the remaining gap later, in order of preference:
 *   1. Turn on the framework's hash-based script integrity in `next.config.ts`
 *      (`experimental.sri`) once it covers inline scripts too, and drop
 *      `'unsafe-inline'` here.
 *   2. Or stop pre-building pages — which would undo architecture decision 4 and
 *      make every page slower, so it is not worth it.
 *
 * A fresh random value is still made for every request and handed to the page as
 * `x-nonce`, so the day option 1 lands this is a one-line change.
 */
/**
 * Where the bot check comes from. Written out rather than imported, because
 * this file deliberately pulls in nothing at all.
 */
const BOT_CHECK_ORIGIN = "https://challenges.cloudflare.com";

function contentSecurityPolicy(isDev: boolean): string {
  const imageSources = ["'self'", "data:", "blob:", storageOrigin].filter(Boolean).join(" ");
  const connectSources = ["'self'", storageOrigin, storageSocket].filter(Boolean).join(" ");

  return [
    "default-src 'self'",
    "base-uri 'self'",
    "object-src 'none'",
    // The modern spelling of "nobody may put our pages in a frame". The older
    // header saying the same thing is in `next.config.ts`; this copy is here so
    // the rule is in the per-request policy too, and neither can go missing on
    // its own.
    "frame-ancestors 'none'",
    // The one outside address a visitor's browser is allowed to reach on an
    // ordinary journey: Cloudflare's bot check. It draws itself in a frame and
    // loads its own script, so both rules have to name it or the check simply
    // never runs and every report is taken without one. It is the "bot-check"
    // entry in `src/server/services/registry.ts`, it is named on the privacy
    // page, and it is the only thing this policy lets in from anywhere else.
    `frame-src ${BOT_CHECK_ORIGIN}`,
    "form-action 'self'",
    // See the long note above. In development the framework also rebuilds pages
    // in the browser, which needs `eval`; that is never allowed on a deployment.
    `script-src 'self' 'unsafe-inline' ${BOT_CHECK_ORIGIN}${isDev ? " 'unsafe-eval'" : ""}`,
    // Styles: our stylesheet plus the inline `style="…"` attributes React writes
    // for measured layout. A style cannot run code, so this is the least
    // dangerous of the permissive rules.
    "style-src 'self' 'unsafe-inline'",
    `img-src ${imageSources}`,
    "media-src 'self' blob:",
    "font-src 'self' data:",
    `connect-src ${connectSources}`,
    "worker-src 'self' blob:",
    "manifest-src 'self'",
    "upgrade-insecure-requests",
  ].join("; ");
}

/* ─────────────────────────────────────────────────────────────────────────────
 * The proxy itself
 * ───────────────────────────────────────────────────────────────────────── */

export async function proxy(request: NextRequest): Promise<NextResponse> {
  const startedAt = performance.now();
  const { pathname } = request.nextUrl;
  const env = deploymentEnv();
  const isDev = env === "development";

  // A fresh random value for this one request. Sixteen random bytes is far more
  // than anybody could guess before the response has been sent. It is handed to
  // the page as `x-nonce` below; the note on `contentSecurityPolicy` explains
  // why it is not yet named in the policy itself.
  const nonce = randomBytes(16).toString("base64");
  const policy = contentSecurityPolicy(isDev);

  const clientKey = clientKeyFor(request);

  /** Everything we hand on to the page that renders this request. */
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set(NONCE_HEADER, nonce);
  requestHeaders.set("content-security-policy", policy);
  requestHeaders.set(CLIENT_KEY_HEADER, clientKey);
  // Note that every `x-hs-*` header and `x-nonce` is *set*, never appended. If a
  // browser sends one of these itself, ours replaces it, so a page can trust
  // what it reads.

  /** Finishes any response: the policy, the timing note, and nothing cached wrongly. */
  const finish = (response: NextResponse, options?: { private?: boolean }): NextResponse => {
    response.headers.set("Content-Security-Policy", policy);
    if (options?.private) {
      // A page that depends on who is asking must never be kept in a shared
      // cache, and must never be shown to the next visitor.
      response.headers.set("Cache-Control", "private, no-store");
    }
    response.headers.set("Server-Timing", `hsproxy;dur=${(performance.now() - startedAt).toFixed(2)}`);
    return response;
  };

  /**
   * A real "not found": the site's own 404 page, with a 404 status — not a blank
   * body. It works by pointing the request at an address that does not exist, so
   * the framework answers it exactly as it answers any mistyped address.
   *
   * Two pieces, not one, and that matters. A one-piece address such as
   * `/_hs-not-found` is caught by the mode page at `/[mode]`, which answers 200
   * with the "page not found" screen — the right picture with the wrong status,
   * and that would have quietly undone the honeypot, the hidden admin console
   * and the workbench guard alike. Two pieces fit no page on the site, so the
   * framework refuses it properly. Both pieces start with an underscore because
   * the framework never turns a folder whose name starts with one into a page.
   */
  const notFound = (): NextResponse => {
    const url = request.nextUrl.clone();
    url.pathname = NOT_FOUND_PATH;
    url.search = "";
    return finish(NextResponse.rewrite(url, { request: { headers: requestHeaders } }), {
      private: true,
    });
  };

  // ── 1. Is this visitor already locked out? ────────────────────────────────
  // Cheapest possible refusal, so it goes first.
  if (isGated(request, clientKey)) {
    return notFound();
  }

  // ── 2. Has this request just walked into a honeypot? ──────────────────────
  if (isHoneypot(pathname)) {
    const expiresAt = nowSeconds() + HONEYPOT_BLOCK_SECONDS;
    const response = notFound();
    response.cookies.set({
      name: GATE_COOKIE,
      value: `${expiresAt}.${signGate(clientKey, expiresAt)}`,
      httpOnly: true,
      sameSite: "lax",
      secure: !isDev,
      path: "/",
      maxAge: HONEYPOT_BLOCK_SECONDS,
    });
    return response;
  }

  // ── 3. The workbench is a preview-only thing ──────────────────────────────
  if (env === "production" && WORKBENCH_PREFIXES.some((prefix) => startsWithSegment(pathname, prefix))) {
    return notFound();
  }

  // ── 4. Is this an address the site answers at all? ────────────────────────
  // The mode page at `/[mode]` accepts any word, so an unknown first piece has
  // to be caught here or the site answers 200 with a "page not found" screen.
  const first = firstSegment(pathname);
  if (first !== "" && !first.includes(".") && !KNOWN_FIRST_SEGMENTS.has(first)) {
    return notFound();
  }

  // The six legal documents are a fixed list. An address under /legal/ that is
  // not one of them must answer with a real "not found", and with the newer
  // caching model that can only be decided here: every changing address sends
  // its static shell before the page itself runs, so the page can no longer set
  // the status. Written out rather than imported, because this file
  // deliberately imports nothing from the rest of the site;
  // `tests/proxy-not-found.spec.ts` fails if the two lists ever disagree.
  if (first === "legal") {
    const doc = pathname.split("/")[2] ?? "";
    if (doc !== "" && !KNOWN_LEGAL_DOCS.has(doc)) {
      return notFound();
    }
  }

  // ── 5. Region: currency and units, defaulted from the country ─────────────
  const detectedCountry = countryFromHeaders(request.headers);
  const chosen = regionFromCookies((name) => request.cookies.get(name)?.value);
  const region = resolveRegion(detectedCountry, chosen);

  requestHeaders.set(REGION_HEADERS.country, region.country);
  requestHeaders.set(REGION_HEADERS.currency, region.currency);
  requestHeaders.set(REGION_HEADERS.units, region.units);
  requestHeaders.set(REGION_HEADERS.regionClass, region.regionClass);

  // ── 6. Who is asking, if the page needs to know ───────────────────────────
  const wantsSignIn = SIGNED_IN_PREFIXES.some((prefix) => startsWithSegment(pathname, prefix));
  const wantsAdmin = startsWithSegment(pathname, ADMIN_PREFIX);
  const isGuarded = wantsSignIn || wantsAdmin;

  /** Cookies the sign-in library renews while we are checking the pass. */
  const refreshed: { name: string; value: string; options: CookieOptions }[] = [];

  /**
   * Three answers, not two. "We could not tell" is its own case, and it must not
   * be mistaken for "signed out" — that would push a signed-in person to the
   * sign-in page every time the sign-in service had a slow moment.
   */
  let who: Claims = { state: "signed-out" };

  if (isGuarded) {
    // The quick answer first: no sign-in cookie at all means signed out, and we
    // can say so without building anything.
    who = hasSessionCookie(request) ? await readClaims(request, refreshed) : { state: "signed-out" };
  }

  const definitelySignedOut = who.state === "signed-out";
  const isAdmin = who.state === "signed-in" && who.isAdmin;
  // When we could not tell, the page is allowed to load and the data layer
  // decides — it checks the session again anyway, on every single read.
  const couldNotTell = who.state === "unknown";

  /** Puts any renewed sign-in cookie on whatever response we send back. */
  const applyRefreshed = (response: NextResponse): NextResponse => {
    for (const cookie of refreshed) {
      response.cookies.set({ ...cookie.options, name: cookie.name, value: cookie.value });
    }
    return response;
  };

  // The admin console does not exist for anybody who is not an administrator.
  if (wantsAdmin && !isAdmin && !couldNotTell) {
    return applyRefreshed(notFound());
  }

  // Everything else behind a sign-in gets sent to the sign-in page and brought
  // back afterwards. A crawler is never redirected — it must see what a person
  // sees, and a crawler has no session to be missing in the first place.
  if (wantsSignIn && definitelySignedOut && !looksLikeCrawler(request.headers.get("user-agent") ?? "")) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = "";
    url.searchParams.set("next", `${pathname}${request.nextUrl.search}`);
    return applyRefreshed(finish(NextResponse.redirect(url), { private: true }));
  }

  // ── 7. Carry on to the page ───────────────────────────────────────────────
  const response = finish(NextResponse.next({ request: { headers: requestHeaders } }), {
    private: isGuarded,
  });
  applyRefreshed(response);

  // The region defaults are written only when they are missing. A visitor who
  // picked a country by hand keeps it — that is the whole rule.
  const regionCookie = { httpOnly: false, sameSite: "lax" as const, secure: !isDev, path: "/", maxAge: REGION_COOKIE_SECONDS };
  if (!request.cookies.has(REGION_COOKIES.country)) {
    response.cookies.set({ name: REGION_COOKIES.country, value: region.country, ...regionCookie });
  }
  if (!request.cookies.has(REGION_COOKIES.currency)) {
    response.cookies.set({ name: REGION_COOKIES.currency, value: region.currency, ...regionCookie });
  }
  if (!request.cookies.has(REGION_COOKIES.units)) {
    response.cookies.set({ name: REGION_COOKIES.units, value: region.units, ...regionCookie });
  }
  if (!request.cookies.has(REGION_COOKIES.regionClass)) {
    response.cookies.set({ name: REGION_COOKIES.regionClass, value: region.regionClass, ...regionCookie });
  }

  return response;
}

/**
 * What we managed to work out about the person asking.
 *
 * `unknown` is deliberate. "We could not tell" and "nobody is signed in" are
 * different answers and lead to different behaviour.
 */
type Claims =
  | { state: "signed-in"; userId: string; isAdmin: boolean }
  | { state: "signed-out" }
  | { state: "unknown" };

/**
 * How long we are willing to wait for the sign-in service before giving up and
 * letting the page decide. Under a second: this is a courtesy check, and no
 * visitor should ever wait on it.
 */
const CLAIMS_TIMEOUT_SECONDS = 0.8;

/**
 * Did the sign-in service fail to answer, as opposed to answering "no"?
 *
 * The sign-in library gives a network failure its own name and no status code.
 * We read those two things and nothing else, so a change in wording elsewhere in
 * the library cannot quietly turn an outage into a mass sign-out.
 */
function isServiceUnreachable(error: unknown): boolean {
  if (typeof error !== "object" || error === null) return false;
  const { name, status } = error as { name?: unknown; status?: unknown };
  if (name === "AuthRetryableFetchError") return true;
  return typeof status === "number" && status >= 500;
}

/**
 * Reads the visitor's pass, and lets the sign-in library renew it if it is close
 * to expiring.
 *
 * This is not a database call. The pass is signed; checking that signature is
 * arithmetic done here, on our own server. The only time anything leaves this
 * machine is when a pass is old enough to need renewing, which is rare, and the
 * renewed cookie is written to the response so the next request is quick again.
 *
 * A pass that is present but does not check out means "signed out" — that is the
 * safe direction, and the worst outcome is being asked to sign in again. A check
 * that never comes back in time, or that throws, means "we could not tell", and
 * the visitor is let through to a page whose data layer will check properly.
 */
async function readClaims(
  request: NextRequest,
  refreshed: { name: string; value: string; options: CookieOptions }[],
): Promise<Claims> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return { state: "unknown" };

  let timer: ReturnType<typeof setTimeout> | undefined;

  try {
    const supabase = createServerClient(url, key, {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          for (const cookie of cookiesToSet) {
            refreshed.push({
              name: cookie.name,
              value: cookie.value,
              options: cookie.options ?? {},
            });
          }
        },
      },
    });

    const giveUp = new Promise<Claims>((resolve) => {
      timer = setTimeout(
        () => resolve({ state: "unknown" }),
        CLAIMS_TIMEOUT_SECONDS * 1000,
      );
    });

    const check = supabase.auth.getClaims().then(({ data, error }): Claims => {
      // A pass that fails its own check means signed out. A pass we could not
      // check *because the sign-in service did not answer* means we do not know,
      // and guessing "signed out" there would sign people out during an outage.
      if (error) return isServiceUnreachable(error) ? { state: "unknown" } : { state: "signed-out" };
      if (!data?.claims) return { state: "signed-out" };

      const claims = data.claims;
      if (typeof claims.sub !== "string" || claims.sub.length === 0) {
        return { state: "signed-out" };
      }

      // Only what our own server writes decides what somebody may do. Anything a
      // person can edit about themselves is never read here.
      const appMetadata: unknown = claims.app_metadata;
      const role =
        typeof appMetadata === "object" && appMetadata !== null
          ? (appMetadata as { role?: unknown }).role
          : undefined;

      return { state: "signed-in", userId: claims.sub, isAdmin: role === "admin" };
    });

    return await Promise.race([check, giveUp]);
  } catch {
    return { state: "unknown" };
  } finally {
    if (timer) clearTimeout(timer);
  }
}

/**
 * Where the proxy runs.
 *
 * Everything except the framework's own build output and the files we ship in
 * `public/`. Those need no policy, no region and no session, and skipping them
 * is most of what keeps this file cheap.
 */
export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|favicon.svg|icons/|splash/|og/|email/|spot/|robots.txt|sitemap.xml|manifest.webmanifest|sw.js).*)",
  ],
};
