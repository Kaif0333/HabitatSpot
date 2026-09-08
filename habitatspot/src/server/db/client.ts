import { createBrowserClient, createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import type { SupabaseClient } from "@supabase/supabase-js";

import { supabaseAnonKey, supabaseUrl } from "./env";
import type { Database } from "./types";

/**
 * The two ordinary ways to reach the database.
 *
 * Plain English: both clients below sign in as *the person using the site* and
 * nobody else. Every table denies everything by default (build plan §4.2), so
 * these clients can only ever read and write what that person is allowed to.
 * That is on purpose: a mistake here cannot leak somebody else's data.
 *
 * The full-rights client lives next door in `service.ts` and may only be
 * imported from `src/app/api/**` and `src/server/jobs/**`.
 *
 * Which one to use:
 *  · a page, layout, server function or route handler → `getServerDbClient()`
 *  · a browser component (sign-in forms, live updates) → `getBrowserDbClient()`
 *
 * A page should not call either of these directly. Pages call the data layer in
 * `src/server/dal/`, which resolves the session first — that is the rule that
 * stops "is this person allowed?" from ever being forgotten.
 */

/** A database client that carries a person's session. */
export type DbClient = SupabaseClient<Database>;

/**
 * The browser client. One per tab, kept in this variable so a page that mounts
 * several components does not open several connections.
 */
let browserClient: DbClient | undefined;

/**
 * The client for code that runs in the visitor's browser.
 *
 * The session lives in cookies, which is what lets the server read it too.
 */
export function getBrowserDbClient(): DbClient {
  if (typeof window === "undefined") {
    throw new Error(
      "getBrowserDbClient() was called on the server. Use getServerDbClient() there.",
    );
  }
  browserClient ??= createBrowserClient<Database>(
    supabaseUrl(),
    supabaseAnonKey(),
  );
  return browserClient;
}

/**
 * The client for code that runs on our own server: pages, layouts, server
 * functions and route handlers.
 *
 * A fresh client is made for every request. Sharing one between requests would
 * hand one person's session to the next visitor, so we never do it.
 *
 * About the cookie writing below: when the sign-in token is close to expiring,
 * the client quietly renews it and needs to write the new one back. A page or
 * layout is not allowed to write cookies — only a route handler or a server
 * function is — so the write is wrapped in a "try, and shrug if it fails". The
 * renewal is then done on the next request by the proxy (`src/proxy.ts`,
 * ticket HS-005), which is allowed to write. That is the arrangement the
 * framework and the database library both expect.
 */
export async function getServerDbClient(): Promise<DbClient> {
  // `cookies()` is awaited in this framework version — the old synchronous
  // form is gone (codebase map §13.1).
  const cookieStore = await cookies();

  return createServerClient<Database>(supabaseUrl(), supabaseAnonKey(), {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options);
          }
        } catch {
          // A page or layout may not write cookies. The proxy renews the
          // session on the next request instead. Nothing is lost.
        }
      },
    },
  });
}
