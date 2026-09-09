import { createClient } from "@supabase/supabase-js";
import type { SupabaseClient } from "@supabase/supabase-js";

import { supabaseServiceRoleKey, supabaseUrl } from "./env";
import type { Database } from "./types";

/**
 * The full-rights database client — the one that can read and write anything.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * READ THIS BEFORE IMPORTING THIS FILE.
 *
 * Plain English: this client ignores every "is this person allowed?" rule in
 * the database. It exists for two jobs only, and both of them are jobs where
 * there is no person on the other end:
 *
 *   1. `src/app/api/**`        our own route handlers — the payment callback,
 *                              the upload finisher, scheduled work
 *   2. `src/server/jobs/**`    the nightly jobs
 *
 * Anywhere else — a page, a layout, a component, the data layer — this client
 * is a security hole, because it would happily fetch a stranger's phone number.
 * Use `getServerDbClient()` from `./client` there instead.
 *
 * Two things stop that from happening by accident:
 *   · a style rule that fails the build if this file is imported from anywhere
 *     else (ticket HS-016 adds it to `eslint.config.mjs`)
 *   · the guard below, which throws at run time
 * ─────────────────────────────────────────────────────────────────────────────
 */

/** A database client with no restrictions at all. */
export type ServiceDbClient = SupabaseClient<Database>;

/**
 * Folder paths that are allowed to reach for this client, written in both
 * slash directions because Windows and the server disagree about which to use.
 */
const ALLOWED_CALLERS = [
  "src/app/api/",
  "src\\app\\api\\",
  "app/api/",
  "app\\api\\",
  "src/server/jobs/",
  "src\\server\\jobs\\",
  "server/jobs/",
  "server\\jobs\\",
];

/** Lines in a stack trace that tell us nothing about our own code. */
function isOurOwnFrame(line: string): boolean {
  if (line.includes("node:internal")) return false;
  if (line.includes("node_modules")) return false;
  // While the site is being developed the bundler rewrites every file into a
  // numbered chunk under `.next/dev/`, so the trace names no source file at
  // all. Those lines are not evidence either way, and reading them as evidence
  // made the guard refuse honest route handlers. Dropping them leaves no
  // frames, which is the "we do not guess" case below. A built site is not
  // affected: its frames still say `app/api/…`, and the guard still bites.
  if (line.includes(".next/dev/") || line.includes(".next\\dev\\")) return false;
  if (line.includes("/db/service") || line.includes("\\db\\service")) {
    return false;
  }
  return line.includes("/") || line.includes("\\");
}

/**
 * Checks who is asking for the full-rights client.
 *
 * Deliberately cautious in both directions:
 *  · if the stack cannot be read at all, we do not guess — the style rule is
 *    the real enforcement, and a wrong guess here would break a live payment
 *    callback for no good reason;
 *  · when we *can* read it and the caller is somewhere it should not be, we
 *    throw during development and testing so the mistake is found on the day
 *    it is made rather than months later.
 */
function assertCallerIsAllowed(): void {
  if (process.env.NODE_ENV === "production") return;

  const stack = new Error("service-role client requested").stack;
  if (!stack) return;

  const frames = stack.split("\n").slice(1).filter(isOurOwnFrame);
  if (frames.length === 0) return;

  const allowed = frames.some((frame) =>
    ALLOWED_CALLERS.some((folder) => frame.includes(folder)),
  );
  if (allowed) return;

  throw new Error(
    [
      "The full-rights database client was requested from a file that may not use it.",
      "It is allowed only from src/app/api/** and src/server/jobs/**.",
      "Use getServerDbClient() from src/server/db/client.ts instead — it carries the",
      "person's own session, so the database's own rules still apply.",
      `Nearest caller: ${frames[0]?.trim() ?? "unknown"}`,
    ].join("\n"),
  );
}

/**
 * Builds the full-rights client.
 *
 * Called as a function rather than exported as a ready-made value on purpose:
 * a ready-made value would be built the moment any file imported this one,
 * which is exactly the accident we are trying to prevent.
 */
export function getServiceDbClient(): ServiceDbClient {
  if (typeof window !== "undefined") {
    // This should be impossible — the key is not a NEXT_PUBLIC_ setting, so it
    // never reaches a browser bundle. The check is here so that if it somehow
    // did, the page breaks loudly instead of leaking quietly.
    throw new Error(
      "The full-rights database client was reached from a browser. Rotate SUPABASE_SERVICE_ROLE_KEY immediately.",
    );
  }

  assertCallerIsAllowed();

  return createClient<Database>(supabaseUrl(), supabaseServiceRoleKey(), {
    auth: {
      // There is no person here, so there is no session to keep, refresh or
      // read back out of a web address.
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
    global: {
      // So a slow query in the logs can be traced to the job that made it.
      headers: { "x-habitatspot-client": "service-role" },
    },
  });
}
