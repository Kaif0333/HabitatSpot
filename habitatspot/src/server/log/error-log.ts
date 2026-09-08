import { scrub, setErrorLogSink } from "../services/errorCapture";
import type { CapturedError, ErrorSeverity } from "../services/errorCapture";

/**
 * The `error_log` table — where a server error is written down, and the fence
 * around what may be written down with it.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * Plain English, because this is a promise on the privacy page rather than a
 * technical detail:
 *
 * There is no outside error-watching company. When something breaks on our
 * server, what broke is written into our own database, in our own region, and
 * it stops there (docs/decisions.md, 8 September 2026).
 *
 * Three things are never attached to an error, no matter what:
 *
 *   1. **chat text** — a message between two people, in either direction;
 *   2. **a contact detail** — a phone number, an email address, an exact
 *      street address, a payment reference;
 *   3. **a free-text report reason** — what somebody typed when reporting a
 *      listing, a job or another person.
 *
 * The reason is simple. An error log is the least guarded thing a company
 * owns: it is read on a phone at midnight, pasted into a message, kept for
 * months. Anything in it is, in practice, out. So the rule is not "be careful
 * what you attach" — it is that this file refuses to write those things at
 * all, whatever the caller passes.
 *
 * Two nets, in this order:
 *   · `scrub()` in `../services/errorCapture` blanks anything that *looks*
 *     like a contact detail or a key, wherever it appears in the message;
 *   · `toErrorLogRow()` below then throws away any extra fact whose name
 *     suggests it holds words a person wrote.
 *
 * A row also carries no account, no visitor address and no session. Knowing
 * *who* hit the error is not worth what it would cost if the log ever leaked;
 * "where" — our own name for the place in the code — is enough to fix it.
 * ─────────────────────────────────────────────────────────────────────────────
 */

/** The table this file writes to. Named once so nothing else guesses it. */
export const ERROR_LOG_TABLE = "error_log";

/** One row of `error_log`, exactly as it is written. */
export type ErrorLogRow = {
  severity: ErrorSeverity;
  /** Our own name for the place in the code, e.g. "api/tiles/map". */
  where: string;
  /** What happened, scrubbed. */
  message: string;
  /** A shortened, scrubbed stack, or nothing. */
  stack: string | null;
  /** Small, plainly non-personal facts: a status number, a service name. */
  facts: Record<string, string | number | boolean> | null;
  /** When it happened, as an ISO 8601 string in UTC. */
  occurred_at: string;
};

/** Writes one row. Given by the caller, because only our own API routes and nightly jobs may hold a database client with rights. */
export type ErrorLogWriter = (row: ErrorLogRow) => Promise<void>;

/**
 * Fact names that mean "a person wrote this".
 *
 * Blunt on purpose, and matched loosely, so a new field called
 * `reporterComment` or `msgBody` is refused on the day it is invented rather
 * than on the day somebody reviews this list. Losing a useful fact costs one
 * more line of investigation; keeping a forbidden one costs a person their
 * privacy.
 */
const FORBIDDEN_FACT_NAME =
  /(message|msg|chat|conversation|body|text|content|comment|note|reason|description|detail|phone|mobile|tel|email|mail|contact|address|street|postcode|zip|name|query|search|term|password|secret|token|otp|code|card|payment|upi|iban|account)/i;

/** How long a fact is allowed to be before it stops being a fact and starts being content. */
const LONGEST_FACT = 80;

/** How many facts are worth keeping. More than this is a payload, not a clue. */
const MOST_FACTS = 12;

/**
 * Turns one captured error into the row that is written, dropping everything
 * the rule above forbids.
 *
 * Pure, and exported, so it can be read and tested on its own — the promise
 * this file makes is only as good as the one function that keeps it.
 */
export function toErrorLogRow(entry: CapturedError): ErrorLogRow {
  return {
    severity: entry.severity,
    where: scrub(entry.where),
    message: scrub(entry.message),
    stack: entry.stack ? scrub(entry.stack) : null,
    facts: keepableFacts(entry.facts),
    occurred_at: entry.at,
  };
}

/** The facts that survive: named innocently, short, and scrubbed anyway. */
function keepableFacts(
  facts: CapturedError["facts"],
): Record<string, string | number | boolean> | null {
  if (!facts) return null;

  const kept: Record<string, string | number | boolean> = {};
  let dropped = 0;

  for (const [name, value] of Object.entries(facts)) {
    if (Object.keys(kept).length >= MOST_FACTS) {
      dropped += 1;
      continue;
    }
    if (FORBIDDEN_FACT_NAME.test(name)) {
      dropped += 1;
      continue;
    }
    if (typeof value === "number" || typeof value === "boolean") {
      kept[name] = value;
      continue;
    }
    if (typeof value !== "string") {
      dropped += 1;
      continue;
    }
    // A long string is a sentence somebody wrote, whatever it is called.
    if (value.length > LONGEST_FACT) {
      dropped += 1;
      continue;
    }
    kept[name] = scrub(value);
  }

  // Say how many were refused, so a developer wondering where their fact went
  // can see that it was thrown away on purpose.
  if (dropped > 0) kept.facts_not_recorded = dropped;

  return Object.keys(kept).length > 0 ? kept : null;
}

/**
 * Send every captured error to the `error_log` table.
 *
 * Called once, at start-up, from a place that is allowed to hold a database
 * client with rights — that is `src/app/api/**` or `src/server/jobs/**`, and
 * nowhere else (docs/decisions.md, 8 September 2026). Passing the writer in,
 * rather than importing a client here, is what keeps that rule true.
 *
 * If the write fails — the table is missing, the database is unreachable — the
 * error is printed to the server's own log instead and nothing is thrown.
 * Recording a failure must never cause one.
 */
export function installErrorLog(write: ErrorLogWriter): void {
  setErrorLogSink(async (entry) => {
    const row = toErrorLogRow(entry);
    try {
      await write(row);
    } catch (writeFailure) {
      console.error(
        `[habitatspot] error_log write failed (${describeBriefly(writeFailure)}); the error itself: ${JSON.stringify(row)}`,
      );
    }
  });
}

/** Put the plain server log back. Used by tests, so one does not leave a writer behind for the next. */
export function uninstallErrorLog(): void {
  setErrorLogSink();
}

/** One short, scrubbed line about why a write failed. */
function describeBriefly(failure: unknown): string {
  if (failure instanceof Error) return scrub(`${failure.name}: ${failure.message}`);
  return "the database refused it";
}
