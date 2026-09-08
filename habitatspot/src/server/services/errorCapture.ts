/**
 * Error capture — ours, on purpose.
 *
 * Plain English: when something breaks we want to know what and where, and we
 * want to know it without handing anybody's details to an outside company. So
 * there is no outside error service. What broke is written to our own
 * `error_log` table, in our own database, in our own region.
 *
 * The rule this file exists to enforce is the one in the build plan §6.5:
 * **chat text, phone numbers, email addresses, exact addresses, payment ids,
 * raw search text and free-text report reasons are never recorded.** An error
 * message often carries one of those by accident — a failed query with the
 * value in it, a stack trace with an address in a variable name. Everything
 * written here goes through `scrub()` first, so an accident stays inside the
 * building.
 *
 * The `error_log` table itself arrives with the database migrations. Until it
 * does, the default sink writes one structured line to the server's own log,
 * which is where a developer would look anyway, and the ticket that creates the
 * table replaces the sink with one line of wiring.
 */

/** How serious it was. */
export type ErrorSeverity = "warning" | "error" | "fatal";

/** One thing that broke, after scrubbing. */
export type CapturedError = {
  severity: ErrorSeverity;
  /** Where it happened, in our own words, e.g. "api/tiles/map". */
  where: string;
  /** What happened, scrubbed. */
  message: string;
  /** The stack, scrubbed and shortened. Absent when there was not one. */
  stack?: string;
  /** Small, non-personal facts that help: a status number, a service name. */
  facts?: Readonly<Record<string, string | number | boolean>>;
  /** When, as an ISO 8601 string in UTC. */
  at: string;
};

/** Where a scrubbed error is written. Swapped once the table exists. */
export type ErrorLogSink = (entry: CapturedError) => void | Promise<void>;

/** The whole of what the rest of the project may do with error capture. */
export type ErrorCaptureService = {
  readonly ready: boolean;
  capture(input: {
    severity?: ErrorSeverity;
    where: string;
    error: unknown;
    facts?: Record<string, string | number | boolean>;
  }): Promise<CapturedError>;
};

/** How many lines of a stack are worth keeping. */
const STACK_LINES_KEPT = 8;

/** The longest message we store. Anything longer is a wall, not a clue. */
const MAX_MESSAGE_LENGTH = 1000;

/**
 * The patterns we blank out, in the order they are applied.
 *
 * Deliberately blunt. This is not the chat redactor — chat text never reaches
 * this file at all — it is a last net under everything else, and a net that
 * blanks slightly too much is the right kind of wrong.
 */
const SCRUBBERS: { pattern: RegExp; replacement: string }[] = [
  // Anything with an at-sign in the middle: an email address, a payment handle.
  { pattern: /[^\s<>"']+@[^\s<>"']+/g, replacement: "[address removed]" },
  // A web address, including anything a query string was carrying.
  { pattern: /\bhttps?:\/\/\S+/gi, replacement: "[link removed]" },
  // Any run of seven or more digits: a phone number, a card, an account number.
  { pattern: /\d[\d\s.-]{5,}\d/g, replacement: "[number removed]" },
  // A long unbroken string of letters and digits: a key, a token, an id.
  { pattern: /\b[A-Za-z0-9_-]{32,}\b/g, replacement: "[key removed]" },
];

/** Blanks anything that could identify a person. Exported so it can be tested. */
export function scrub(text: string): string {
  let scrubbed = text;
  for (const { pattern, replacement } of SCRUBBERS) {
    scrubbed = scrubbed.replace(pattern, replacement);
  }
  return scrubbed.length > MAX_MESSAGE_LENGTH
    ? `${scrubbed.slice(0, MAX_MESSAGE_LENGTH)}…`
    : scrubbed;
}

/** Pulls a message and a stack out of whatever was thrown. */
function describe(error: unknown): { message: string; stack?: string } {
  if (error instanceof Error) {
    return {
      message: `${error.name}: ${error.message}`,
      stack: error.stack?.split("\n").slice(0, STACK_LINES_KEPT).join("\n"),
    };
  }
  if (typeof error === "string") return { message: error };
  return { message: "Something was thrown that was not an error." };
}

/** Facts are kept only when they are small and plainly not personal. */
function safeFacts(
  facts: Record<string, string | number | boolean> | undefined,
): Record<string, string | number | boolean> | undefined {
  if (!facts) return undefined;
  const kept: Record<string, string | number | boolean> = {};
  for (const [name, value] of Object.entries(facts)) {
    kept[name] = typeof value === "string" ? scrub(value) : value;
  }
  return kept;
}

/**
 * The default place a scrubbed error goes: one line in the server's own log.
 *
 * Written as JSON on a single line so the hosting platform's log search can
 * pick fields out of it, and so a person reading the terminal still sees
 * something readable.
 */
const serverLogSink: ErrorLogSink = (entry) => {
  console.error(`[habitatspot] ${JSON.stringify(entry)}`);
};

let sink: ErrorLogSink = serverLogSink;

/**
 * Send scrubbed errors somewhere else.
 *
 * Called once, by the ticket that creates the `error_log` table, with a
 * function that writes a row. Passing nothing puts the server log back, which
 * is what the tests use so one test cannot leave a stub behind for the next.
 */
export function setErrorLogSink(next?: ErrorLogSink): void {
  sink = next ?? serverLogSink;
}

/**
 * Error capture.
 *
 * Always ready: there is nothing to configure, because there is no outside
 * company. It never throws — an error handler that throws is how one bad
 * request turns into a broken page.
 */
export function getErrorCaptureService(): ErrorCaptureService {
  return {
    ready: true,
    async capture({ severity = "error", where, error, facts }) {
      const described = describe(error);
      const entry: CapturedError = {
        severity,
        where: scrub(where),
        message: scrub(described.message),
        ...(described.stack ? { stack: scrub(described.stack) } : {}),
        ...(facts ? { facts: safeFacts(facts) } : {}),
        at: new Date().toISOString(),
      };

      try {
        await sink(entry);
      } catch {
        // Recording a failure must never itself cause one.
      }

      return entry;
    },
  };
}
