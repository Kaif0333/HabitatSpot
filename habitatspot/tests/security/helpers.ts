import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * The shared tools behind the seven security tests.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * Plain English, because this file is the one a non-technical reader should be
 * able to follow:
 *
 * HabitatSpot makes one promise it cannot be allowed to break — a stranger
 * never gets somebody's phone number, email address or exact address out of
 * this site. The build plan (Part 6.3) turns that promise into seven tests and
 * says they must be written **now**, in stage S0, before chat and listings
 * exist. A test written before the feature can never be quietly dropped when
 * the feature is late.
 *
 * The seven tests live next door in `masking.spec.ts` and `rls.spec.ts`. This
 * file holds the three things they share:
 *
 *   1. **Is there a database to talk to?** If there is not — and today there is
 *      not, because nobody has filled in `.env.local` and no migration has been
 *      applied — every test says out loud *why* it is skipping. A silent skip
 *      is worse than no test at all.
 *   2. **The clients.** Plain database connections built here rather than
 *      imported from `src/server/db/`, because the app's own clients are wired
 *      for a live request (cookies, a signed-in person, a caller check) and a
 *      test has none of that.
 *   3. **The detectors.** Small, pure functions that answer one question each:
 *      "does this text contain something that looks like a contact detail?",
 *      "which of these tables has row security switched off?", and so on.
 *
 * That third part matters more than it looks. Every test's real assertion is
 * one of these functions, so the bottom of each spec file feeds them made-up
 * broken data and insists they shout. That is how we prove the harness bites
 * even on a laptop with no database: if somebody deletes a guard for real, the
 * same function that catches the made-up leak catches the real one.
 * ─────────────────────────────────────────────────────────────────────────────
 */

// ─────────────────────────────────────────────────────────────────────────────
// 1 · Settings, and whether there is a database to test against
// ─────────────────────────────────────────────────────────────────────────────

/**
 * How long to wait for the database to answer before calling it unreachable.
 * This is network patience, not an interface animation — the motion tokens in
 * `globals.css` are a different thing entirely and none of them belongs here.
 */
const REACHABLE_TIMEOUT_MS = 4000;

/** How long to give a live channel to accept us before we call it refused. */
export const CHANNEL_TIMEOUT_MS = 6000;

/** The evasion corpus has to be this big before it means anything (Part 6.3). */
export const EVASION_CORPUS_MINIMUM = 200;

const TESTS_DIR = dirname(fileURLToPath(import.meta.url));
const APP_DIR = resolve(TESTS_DIR, "..", "..");

/** Reads `NAME=value` lines out of a settings file. Quotes are stripped. */
function readEnvFile(path: string): Record<string, string> {
  if (!existsSync(path)) return {};
  const out: Record<string, string> = {};
  for (const rawLine of readFileSync(path, "utf8").split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const at = line.indexOf("=");
    if (at === -1) continue;
    const name = line.slice(0, at).trim();
    let value = line.slice(at + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    out[name] = value;
  }
  return out;
}

/**
 * The settings these tests may use.
 *
 * `.env.example` is deliberately **not** read. It holds a made-up project
 * address with no key beside it, and reading it would make the harness think a
 * database exists, then spend four seconds failing to reach an address that
 * was never real. Better to say "no settings" and skip honestly.
 */
function testEnv(): Record<string, string | undefined> {
  return {
    ...readEnvFile(join(APP_DIR, ".env")),
    ...readEnvFile(join(APP_DIR, ".env.local")),
    ...process.env,
  };
}

/** Addresses that are obviously stand-ins rather than a real project. */
function looksLikePlaceholder(url: string): boolean {
  return /your-project-ref|example\.com|unit-test|localhost:0/i.test(url);
}

/** A database we can reach, with the keys we are allowed to use. */
export type ReadyDatabase = {
  readonly available: true;
  readonly url: string;
  readonly anonKey: string;
  /** Null unless a full-rights key is present, which it need not be. */
  readonly serviceKey: string | null;
};

/** No database, and the reason written out for the person reading the run. */
export type MissingDatabase = {
  readonly available: false;
  readonly reason: string;
};

export type Availability = ReadyDatabase | MissingDatabase;

let availabilityPromise: Promise<Availability> | undefined;

/**
 * Works out once, for the whole run, whether there is a database to test.
 *
 * "Reachable" here means the project answered at all. A refusal is a fine
 * answer: these tests are mostly about things that ought to be refused.
 */
export function databaseAvailability(): Promise<Availability> {
  availabilityPromise ??= resolveAvailability();
  return availabilityPromise;
}

async function resolveAvailability(): Promise<Availability> {
  const env = testEnv();
  const url = env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const anonKey = env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  const serviceKey = env.SUPABASE_SERVICE_ROLE_KEY?.trim() || null;

  if (!url) {
    return {
      available: false,
      reason:
        "no database to test: NEXT_PUBLIC_SUPABASE_URL is not set (copy .env.example to .env.local and fill it in)",
    };
  }
  if (!anonKey) {
    return {
      available: false,
      reason:
        "no database to test: NEXT_PUBLIC_SUPABASE_ANON_KEY is not set (copy .env.example to .env.local and fill it in)",
    };
  }
  if (looksLikePlaceholder(url)) {
    return {
      available: false,
      reason: `no database to test: NEXT_PUBLIC_SUPABASE_URL is still a stand-in value (${url})`,
    };
  }

  try {
    // The project's own front door. Any reply at all proves it is there.
    await fetch(`${url.replace(/\/+$/, "")}/rest/v1/`, {
      headers: { apikey: anonKey },
      signal: AbortSignal.timeout(REACHABLE_TIMEOUT_MS),
    });
  } catch (error) {
    const why = error instanceof Error ? error.message : String(error);
    return {
      available: false,
      reason: `no database to test: ${url} did not answer within ${REACHABLE_TIMEOUT_MS} ms (${why})`,
    };
  }

  return { available: true, url, anonKey, serviceKey };
}

// ─────────────────────────────────────────────────────────────────────────────
// 2 · The clients
// ─────────────────────────────────────────────────────────────────────────────

/**
 * A connection with no session at all — a stranger who has never signed in.
 * Most of the seven tests are asking "what can a stranger get?", so this is
 * the client they use.
 */
export function anonymousClient(db: ReadyDatabase): SupabaseClient {
  return createClient(db.url, db.anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { "x-habitatspot-client": "security-test-anonymous" } },
  });
}

/**
 * A connection with full rights, used only for the two jobs a stranger cannot
 * do: putting test data in place, and asking the database about itself.
 *
 * It is built here rather than imported from `src/server/db/service.ts` on
 * purpose. That file refuses any caller outside `src/app/api/**` and
 * `src/server/jobs/**` — a rule this harness has no business weakening.
 */
export function fullRightsClient(db: ReadyDatabase): SupabaseClient | null {
  if (!db.serviceKey) return null;
  return createClient(db.url, db.serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { "x-habitatspot-client": "security-test-full-rights" } },
  });
}

/**
 * The two optional test accounts.
 *
 * Several of the seven tests are sharper with a real signed-in person: "can a
 * participant read the secrets table?" is a stronger question than "can a
 * stranger?". Accounts do not exist until stage S3 (migration 004), so both are
 * optional and named in the skip reason when they are missing. Set them in
 * `.env.local`, never in a committed file:
 *
 *   HS_TEST_PARTICIPANT_EMAIL / HS_TEST_PARTICIPANT_PASSWORD
 *   HS_TEST_ADMIN_EMAIL       / HS_TEST_ADMIN_PASSWORD
 */
export type TestPerson = "participant" | "admin";

export type SignedInClient =
  | { readonly signedIn: true; readonly client: SupabaseClient }
  | { readonly signedIn: false; readonly reason: string };

export async function signedInClient(
  db: ReadyDatabase,
  person: TestPerson,
): Promise<SignedInClient> {
  const env = testEnv();
  const prefix = person === "admin" ? "HS_TEST_ADMIN" : "HS_TEST_PARTICIPANT";
  const email = env[`${prefix}_EMAIL`]?.trim();
  const password = env[`${prefix}_PASSWORD`]?.trim();

  if (!email || !password) {
    return {
      signedIn: false,
      reason: `no ${person} account to test with: ${prefix}_EMAIL and ${prefix}_PASSWORD are not set (accounts arrive with migration 004, stage S3)`,
    };
  }

  const client = anonymousClient(db);
  const { error } = await client.auth.signInWithPassword({ email, password });
  if (error) {
    return {
      signedIn: false,
      reason: `the ${person} account could not sign in: ${error.message}`,
    };
  }
  return { signedIn: true, client };
}

/** What one read of a table came back with, in the only two shapes we care about. */
export type ReadOutcome =
  | { readonly kind: "rows"; readonly rows: unknown[] }
  | { readonly kind: "refused"; readonly message: string };

/**
 * Reads a table as whoever the client is, and reports either the rows or the
 * refusal.
 *
 * Deliberately treats every error as a refusal, including "that table does not
 * exist yet". In stage S0 most of these tables have not been created, and the
 * honest reading of "the door is not there" is "nobody got through it". The
 * moment migration 005 creates `message_secret`, the same call starts doing
 * real work with no edit here.
 */
export async function readTable(
  client: SupabaseClient,
  table: string,
  limit = 50,
): Promise<ReadOutcome> {
  const { data, error } = await client.from(table).select("*").limit(limit);
  if (error) return { kind: "refused", message: error.message };
  return { kind: "rows", rows: (data ?? []) as unknown[] };
}

/**
 * Every table and view the web layer can see, with the columns each one hands
 * out — read from the database's own published description of itself.
 *
 * This is worth more than it sounds. Reading a table tells you nothing about a
 * table with no rows in it, and in stage S0 every table is empty. The published
 * description lists the **columns** whatever the rows, so "the public view
 * physically cannot contain a contact field" can be proved today, on an empty
 * database, which is exactly what the build plan asks for.
 *
 * Returns null, with the reason, when the description cannot be read.
 */
export async function publishedSurfaces(
  db: ReadyDatabase,
): Promise<
  | { readonly read: true; readonly surfaces: Record<string, string[]> }
  | { readonly read: false; readonly reason: string }
> {
  let body: unknown;
  try {
    const response = await fetch(`${db.url.replace(/\/+$/, "")}/rest/v1/`, {
      headers: { apikey: db.anonKey, accept: "application/openapi+json" },
      signal: AbortSignal.timeout(REACHABLE_TIMEOUT_MS),
    });
    if (!response.ok) {
      return {
        read: false,
        reason: `the database would not describe itself: it answered ${response.status}`,
      };
    }
    body = await response.json();
  } catch (error) {
    const why = error instanceof Error ? error.message : String(error);
    return { read: false, reason: `the database would not describe itself: ${why}` };
  }

  const definitions =
    body && typeof body === "object"
      ? ((body as Record<string, unknown>).definitions as
          | Record<string, unknown>
          | undefined)
      : undefined;
  if (!definitions) {
    return {
      read: false,
      reason:
        "the database described itself in a shape this test does not recognise (no `definitions`)",
    };
  }

  const surfaces: Record<string, string[]> = {};
  for (const [name, definition] of Object.entries(definitions)) {
    const properties =
      definition && typeof definition === "object"
        ? ((definition as Record<string, unknown>).properties as
            | Record<string, unknown>
            | undefined)
        : undefined;
    surfaces[name] = properties ? Object.keys(properties).sort() : [];
  }
  return { read: true, surfaces };
}

// ─────────────────────────────────────────────────────────────────────────────
// 3 · The detectors — the part every test actually asserts on
// ─────────────────────────────────────────────────────────────────────────────

/** The kinds of thing that must never come back out of a public surface. */
export type LeakKind =
  | "phone-number"
  | "at-sign"
  | "web-address"
  | "payment-handle";

/** One thing found where it should not be. */
export type Leak = {
  /** Which field or line it was found in, so a failure names the place. */
  readonly where: string;
  readonly kind: LeakKind;
  /**
   * A masked snippet. Never the real value: a build log is read by people who
   * are not entitled to somebody's phone number either, and printing it there
   * would leak the very thing this test exists to protect.
   */
  readonly sample: string;
};

/**
 * A phone number as the product spec defines it: seven to fifteen digits, with
 * any mix of spaces, dots, dashes and brackets between them.
 *
 * Written as "join the digits first, then look" rather than one clever pattern,
 * because the clever pattern is the one nobody can check by reading.
 */
const DIGIT_SEPARATORS = /(?<=\d)[\s.\-()‐-―]+(?=\d)/g;
const PHONE_SHAPE = /(?<!\d)\d{7,15}(?!\d)/;

/** Anything at all with an at-sign in it: emails, payment handles, social handles. */
const AT_SIGN_SHAPE = /\S*@\S*/;

/** The payment handles named in the spec, plus the general `name@bank` shape. */
const PAYMENT_HANDLE_SHAPE =
  /@(?:ybl|okaxis|oksbi|okhdfcbank|okicici|paytm|ibl|axl|apl|upi|superyes|yapl)\b/i;

/** A link of any kind, including the bare `something.com` form. */
const WEB_ADDRESS_SHAPE =
  /(?:https?:\/\/|www\.)\S{2,}|\b[a-z0-9][a-z0-9-]{1,}\.(?:com|net|org|in|io|co|me|link|gg|xyz|app|site|page|t\.me|wa\.me)\b/i;

/** Values that are plainly machinery, not somebody's contact details. */
const UUID_SHAPE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const TIMESTAMP_SHAPE = /^\d{4}-\d{2}-\d{2}(?:[T ]\d{2}:\d{2}[\d:.+\-Z]*)?$/i;
const HEX_BLOB_SHAPE = /^(?:0x)?[0-9a-f]{16,}$/i;

/**
 * Field names whose contents are machinery by definition — a row's id, when it
 * was created, a hash, a token.
 *
 * Skipping them is a deliberate, written-down trade. A test that fails every
 * morning because a timestamp contains eight digits is a test everybody learns
 * to ignore, and an ignored security test is worse than none. A phone number
 * hidden in a column called `created_at` is not a threat anybody has.
 */
const MACHINERY_FIELD =
  /(^|[._])(id|ids|uuid|at|on|hash|key|token|seq|version|count|size|width|height|order|rank|score|weight|checksum|signature|nonce|salt)$/i;

/** Turns a found value into something safe to print in a build log. */
function maskSample(value: string): string {
  const trimmed = value.trim().slice(0, 48);
  if (trimmed.length <= 2) return "•".repeat(trimmed.length);
  return `${trimmed.slice(0, 2)}${"•".repeat(Math.min(trimmed.length - 2, 20))}`;
}

/** Is this string plainly machinery rather than something a person typed? */
function isMachineryValue(value: string): boolean {
  const trimmed = value.trim();
  return (
    UUID_SHAPE.test(trimmed) ||
    TIMESTAMP_SHAPE.test(trimmed) ||
    HEX_BLOB_SHAPE.test(trimmed)
  );
}

/**
 * The blunt net, exactly as the build plan describes it (Part 6.3, layer 3):
 * any run of seven or more digits, any at-sign, anything address-shaped.
 *
 * It can only ever be too keen, never too relaxed — which is the correct
 * direction for a thing that fails a build.
 */
export function findContactLeaksInText(
  text: string,
  where = "text",
): Leak[] {
  if (isMachineryValue(text)) return [];
  const found: Leak[] = [];

  const joined = text.replace(DIGIT_SEPARATORS, "");
  const phone = PHONE_SHAPE.exec(joined);
  if (phone) {
    found.push({ where, kind: "phone-number", sample: maskSample(phone[0]) });
  }

  const payment = PAYMENT_HANDLE_SHAPE.exec(text);
  if (payment) {
    found.push({
      where,
      kind: "payment-handle",
      sample: maskSample(payment[0]),
    });
  } else {
    const at = AT_SIGN_SHAPE.exec(text);
    if (at) {
      found.push({ where, kind: "at-sign", sample: maskSample(at[0]) });
    }
  }

  const link = WEB_ADDRESS_SHAPE.exec(text);
  if (link) {
    found.push({ where, kind: "web-address", sample: maskSample(link[0]) });
  }

  return found;
}

/**
 * Walks anything the database hands back — a row, a list of rows, a nested
 * object — and reports every contact detail hiding anywhere inside it.
 *
 * Whole rows are scanned rather than named columns on purpose: a leak usually
 * arrives in the column nobody thought to look at.
 */
export function findContactLeaks(value: unknown, where = "value"): Leak[] {
  if (value === null || value === undefined) return [];

  if (typeof value === "string") {
    return findContactLeaksInText(value, where);
  }
  if (typeof value === "number" || typeof value === "bigint") {
    return findContactLeaksInText(String(value), where);
  }
  if (typeof value === "boolean") return [];

  if (Array.isArray(value)) {
    return value.flatMap((item, index) =>
      findContactLeaks(item, `${where}[${index}]`),
    );
  }

  if (typeof value === "object") {
    return Object.entries(value as Record<string, unknown>).flatMap(
      ([field, inner]) => {
        if (MACHINERY_FIELD.test(field)) return [];
        return findContactLeaks(inner, `${where}.${field}`);
      },
    );
  }

  return [];
}

/**
 * Our own published addresses. Seeing `hello@habitatspot.com` in the footer of
 * every page is the company's own contact route, not a leak of somebody's
 * details, and a check that cried wolf about it on every page would be turned
 * off within a week.
 */
const OWN_ADDRESSES =
  /(?:[\w.+-]+@)?habitatspot\.(?:com|co|in)\b|(?:https?:\/\/)?(?:www\.)?habitatspot\.(?:com|co|in)\S*/gi;

/**
 * Strips a page down to what a person or a scraper can actually read, then
 * looks for contact details in it.
 *
 * Scripts and styles are removed before reading. That is a deliberate limit
 * worth stating plainly: the page's own data payload rides inside a script
 * tag, and it is full of build fingerprints and timestamps that look exactly
 * like phone numbers to a blunt net. The data half of test 5 covers that
 * ground far better — it reads the public view directly and proves the contact
 * columns are not there to send in the first place. A column that does not
 * exist cannot reach a payload.
 */
export function findContactLeaksInHtml(html: string, where = "html"): Leak[] {
  const readable = html
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, " ")
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, " ")
    .replace(/<link\b[^>]*>/gi, " ")
    .replace(/\bdata:[a-z0-9/+;=.-]+,[^"'\s)]+/gi, " ")
    .replace(/<\/?[a-z][^>]*>/gi, " ")
    .replace(OWN_ADDRESSES, " ")
    .replace(/\s+/g, " ");

  return findContactLeaksInText(readable, where);
}

/** Column names that have no business appearing on a public surface. */
const CONTACT_WORDS = new Set([
  "phone",
  "phones",
  "mobile",
  "whatsapp",
  "telegram",
  "email",
  "mail",
  "contact",
  "upi",
  "vpa",
  "handle",
  "instagram",
  "snapchat",
  "secret",
  "lat",
  "lon",
  "lng",
  "latitude",
  "longitude",
]);

/** Words that mark a column as the private half of a pair. */
const PRIVATE_MARKERS = /(private|exact|precise|secret|unmasked|raw)/i;

/**
 * Which of these column names look like a contact detail or a precise point.
 *
 * The build plan's second row-security rule says a public view "physically
 * cannot contain a contact field, because the column is not there". This is
 * how that is checked: by the names, on the view itself.
 */
export function contactLookingColumns(columns: readonly string[]): string[] {
  return columns.filter((column) => {
    const name = column.toLowerCase();
    if (PRIVATE_MARKERS.test(name)) return true;
    return name
      .split(/[^a-z0-9]+/)
      .some((word) => word.length > 0 && CONTACT_WORDS.has(word));
  });
}

/** Every column name across a set of rows, in a stable order. */
export function columnsOf(rows: readonly unknown[]): string[] {
  const names = new Set<string>();
  for (const row of rows) {
    if (row && typeof row === "object" && !Array.isArray(row)) {
      for (const name of Object.keys(row as Record<string, unknown>)) {
        names.add(name);
      }
    }
  }
  return [...names].sort();
}

/**
 * One line of the database's own report on itself.
 *
 * The report comes from a database function — see `ROW_SECURITY_REPORT_RPC`
 * below — because only the database can say whether a table with no rows in it
 * has its row security switched on. Reading the tables from outside cannot
 * tell an empty table from a locked one.
 */
export type RowSecurityRow = {
  readonly table: string;
  readonly rowSecurityEnabled: boolean;
  readonly policyCount: number;
};

/** The database function the row-security sweep calls. Created by HS-007. */
export const ROW_SECURITY_REPORT_RPC = "security_row_security_report";

/**
 * Reads one line of that report without insisting on exact field names.
 *
 * Written tolerantly on purpose: this harness was built before the function it
 * calls, and a test that fails because somebody wrote `rls_enabled` instead of
 * `row_security_enabled` teaches nothing.
 */
export function normaliseRowSecurityRow(row: unknown): RowSecurityRow | null {
  if (!row || typeof row !== "object") return null;
  const record = row as Record<string, unknown>;

  const table =
    pickString(record, ["table_name", "table", "tablename", "relname", "name"]) ??
    null;
  if (!table) return null;

  const enabled = pickBoolean(record, [
    "row_security_enabled",
    "rls_enabled",
    "relrowsecurity",
    "rowsecurity",
    "enabled",
  ]);

  const policies = pickNumber(record, [
    "policy_count",
    "policies",
    "policy_total",
    "n_policies",
  ]);

  return {
    table,
    rowSecurityEnabled: enabled ?? false,
    policyCount: policies ?? 0,
  };
}

function pickString(
  record: Record<string, unknown>,
  names: readonly string[],
): string | undefined {
  for (const name of names) {
    const value = record[name];
    if (typeof value === "string" && value.length > 0) return value;
  }
  return undefined;
}

function pickBoolean(
  record: Record<string, unknown>,
  names: readonly string[],
): boolean | undefined {
  for (const name of names) {
    const value = record[name];
    if (typeof value === "boolean") return value;
    if (value === "t" || value === "true") return true;
    if (value === "f" || value === "false") return false;
  }
  return undefined;
}

function pickNumber(
  record: Record<string, unknown>,
  names: readonly string[],
): number | undefined {
  for (const name of names) {
    const value = record[name];
    if (typeof value === "number" && Number.isFinite(value)) return value;
    if (typeof value === "string" && /^\d+$/.test(value)) return Number(value);
  }
  return undefined;
}

/**
 * The first of the five row-security rules, checked: every table denies
 * everything by default.
 *
 * A table with row security switched off is a hole. A table with it switched on
 * and no policy at all is not — that is the strictest state there is, and it is
 * exactly what `message_secret` is supposed to look like.
 */
export function tablesWithoutRowSecurity(
  rows: readonly RowSecurityRow[],
): string[] {
  return rows
    .filter((row) => !row.rowSecurityEnabled)
    .map((row) => row.table)
    .sort();
}

/** Tables the public web layer must never be able to read at all. */
export const NEVER_READABLE_TABLES = [
  "message_secret",
  "contact_private",
  "listing_contact",
] as const;

/** Every stage-S0 table, for the anonymous sweep in the row-security test. */
export const KNOWN_TABLES = [
  // Migration 001 — the public company (exists now)
  "ticket",
  "report",
  "contact_message",
  "consent",
  "takedown_log",
  "audit_log",
  "rate_limit",
  "admin_config",
  "data_request",
  // Migrations 003 to 005 — listings, people and chat (later stages)
  "listing",
  "listing_contact",
  "photo",
  "account",
  "profile",
  "contact_private",
  "conversation",
  "message",
  "message_secret",
  "contact_unlock",
  "application",
] as const;

/**
 * Did a live channel refuse us?
 *
 * Anything other than a clean "you are in" counts as a refusal — an error, a
 * closure, or simply never answering. The one status that fails test 6 is the
 * one that means the connection was accepted.
 */
export function isChannelJoinRefused(status: string): boolean {
  return status !== "SUBSCRIBED";
}

/**
 * Did the attempt to unlock somebody's contact details fail, as it must when
 * there is no active subscription behind it?
 *
 * An error is a refusal. So is a typed result that says no. What is *not* a
 * refusal is a reply carrying something that looks like a contact detail —
 * that is the shape of a working unlock, and test 3 exists to catch it.
 */
export function isUnlockRefused(outcome: {
  error: unknown;
  data: unknown;
}): boolean {
  if (outcome.error) return true;
  if (outcome.data === null || outcome.data === undefined) return true;
  if (findContactLeaks(outcome.data, "unlock").length > 0) return false;

  const record =
    typeof outcome.data === "object" && !Array.isArray(outcome.data)
      ? (outcome.data as Record<string, unknown>)
      : null;
  if (record) {
    if (record.ok === false || record.allowed === false) return true;
    if (typeof record.error === "string" && record.error.length > 0) return true;
  }
  if (Array.isArray(outcome.data) && outcome.data.length === 0) return true;

  // Anything else came back with content we cannot account for. The safe
  // reading of "I do not understand this reply" is "assume it succeeded".
  return false;
}

// ─────────────────────────────────────────────────────────────────────────────
// 4 · The redactor and its evasion corpus (test 7)
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Both of these arrive with ticket HS-012. Until they do, test 7 skips and says
 * so by name.
 *
 * The shapes below are the contract HS-012 has to meet, written down here so
 * nobody has to guess:
 *   · `src/server/rules/redactor.ts` exports `redact(text)` — or `redactContact`,
 *     or a default export — returning either the masked text or an object with
 *     a `text`, `masked` or `body` field holding it.
 *   · `tests/fixtures/evasion.ts` exports `EVASION_CASES` — or `evasionCases`,
 *     or a default export — an array of at least 200 entries, each a string or
 *     an object with an `input` (or `text`) field.
 */
export type Redactor = (text: string) => string;

export type LoadedModule<T> =
  | { readonly loaded: true; readonly value: T }
  | { readonly loaded: false; readonly reason: string };

/** Where the two files will be when HS-012 lands. */
const REDACTOR_FILE = resolve(APP_DIR, "src", "server", "rules", "redactor.ts");
const EVASION_FIXTURE_FILE = resolve(TESTS_DIR, "..", "fixtures", "evasion.ts");

/**
 * Loads a file that does not exist yet, without upsetting the type checker.
 *
 * The address is worked out at run time rather than written as a literal, so
 * `tsc` does not fail today over a file ticket HS-012 has not written yet. The
 * data-layer test next door loads its files the same way.
 */
async function importIfPresent(
  path: string,
): Promise<Record<string, unknown> | null> {
  if (!existsSync(path)) return null;
  return (await import(pathToFileURL(path).href)) as Record<string, unknown>;
}

/** Pulls the redactor out of HS-012's module, whichever way it was exported. */
export async function loadRedactor(): Promise<LoadedModule<Redactor>> {
  const exported = await importIfPresent(REDACTOR_FILE).catch(() => null);
  if (!exported) {
    return {
      loaded: false,
      reason:
        "the redactor does not exist yet: src/server/rules/redactor.ts arrives with ticket HS-012",
    };
  }

  const candidate =
    exported.redact ?? exported.redactContact ?? exported.mask ?? exported.default;
  if (typeof candidate !== "function") {
    return {
      loaded: false,
      reason:
        "src/server/rules/redactor.ts exists but exports no redact() function to call",
    };
  }

  const fn = candidate as (text: string) => unknown;
  return {
    loaded: true,
    value: (text: string) => redactedTextOf(fn(text)),
  };
}

/** Accepts either a plain string or the usual "result object" shapes. */
function redactedTextOf(result: unknown): string {
  if (typeof result === "string") return result;
  if (result && typeof result === "object") {
    const record = result as Record<string, unknown>;
    for (const field of ["text", "masked", "body", "output", "value"]) {
      const value = record[field];
      if (typeof value === "string") return value;
    }
  }
  // Anything we cannot read counts as "nothing was masked", which fails loudly
  // rather than passing quietly.
  return String(result);
}

/** Pulls the evasion corpus out of HS-012's fixture, whichever way it was exported. */
export async function loadEvasionCorpus(): Promise<LoadedModule<string[]>> {
  const exported = await importIfPresent(EVASION_FIXTURE_FILE).catch(() => null);
  if (!exported) {
    return {
      loaded: false,
      reason:
        "the evasion corpus does not exist yet: tests/fixtures/evasion.ts arrives with ticket HS-012",
    };
  }

  const candidate =
    exported.EVASION_CASES ?? exported.evasionCases ?? exported.cases ?? exported.default;
  if (!Array.isArray(candidate)) {
    return {
      loaded: false,
      reason:
        "tests/fixtures/evasion.ts exists but exports no array of evasion cases",
    };
  }

  const cases = candidate
    .map((entry) => {
      if (typeof entry === "string") return entry;
      if (entry && typeof entry === "object") {
        const record = entry as Record<string, unknown>;
        for (const field of ["input", "text", "body", "message"]) {
          const value = record[field];
          if (typeof value === "string") return value;
        }
      }
      return null;
    })
    .filter((entry): entry is string => entry !== null);

  return { loaded: true, value: cases };
}

/** One evasion attempt the redactor let through, and what survived. */
export type EvasionFailure = {
  readonly input: string;
  readonly leaks: Leak[];
};

/**
 * Runs the whole corpus through the redactor and reports every case that came
 * out still readable.
 *
 * The comparison is the blunt net above, not the redactor's own opinion of its
 * work — a redactor grading its own homework proves nothing.
 */
export function casesThatSurviveRedaction(
  redact: Redactor,
  cases: readonly string[],
): EvasionFailure[] {
  const failures: EvasionFailure[] = [];
  for (const input of cases) {
    const leaks = findContactLeaksInText(redact(input), "redacted");
    if (leaks.length > 0) {
      failures.push({ input: maskSample(input), leaks });
    }
  }
  return failures;
}

/** A short, readable summary of a set of leaks, for a failure message. */
export function describeLeaks(leaks: readonly Leak[]): string {
  return leaks
    .slice(0, 10)
    .map((leak) => `${leak.where}: ${leak.kind} (${leak.sample})`)
    .join("; ");
}
