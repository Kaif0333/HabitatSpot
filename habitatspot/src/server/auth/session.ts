import type { User } from "@supabase/supabase-js";

import { getServerDbClient } from "@/server/db/client";

import { ForbiddenError, UnauthenticatedError } from "./errors";

/**
 * Who is asking — the one place the answer is worked out.
 *
 * Plain English: every read and write in `src/server/dal/` starts by calling
 * `requireSession()` here. If nobody is signed in, the call stops right there
 * and the page never gets as far as the database.
 *
 * How we decide who somebody is: the browser holds a signed pass (a "token")
 * in a cookie. `getClaims()` checks that signature — usually without talking to
 * the sign-in server at all, because the signature can be verified locally —
 * and hands back what the pass says. A pass that has been tampered with fails
 * that check, so what comes back can be trusted.
 *
 * Two rules we never break:
 *  1. Anything a person can edit about themselves (`user_metadata`) is NEVER
 *     used to decide what they are allowed to do. Only `app_metadata`, which
 *     only our own server can write, decides that.
 *  2. This file never trusts a value the browser sent us in a form or a web
 *     address to say who somebody is.
 */

/** Everything the rest of the code needs to know about the person asking. */
export type Session = {
  /** The account's permanent id. */
  userId: string;
  email: string | null;
  /** The database role on the pass, e.g. `authenticated`. */
  role: string;
  /** True for a visitor given a temporary identity rather than an account. */
  isAnonymous: boolean;
  /** True only when our own server put `role: "admin"` on the account. */
  isAdmin: boolean;
  /** When the pass stops being valid, as seconds since 1970. */
  expiresAt: number;
};

/** Reads `app_metadata.role` without trusting the shape of what comes back. */
function readAdminFlag(appMetadata: unknown): boolean {
  if (typeof appMetadata !== "object" || appMetadata === null) return false;
  const role = (appMetadata as { role?: unknown }).role;
  return role === "admin";
}

/**
 * The person asking, or `null` when nobody is signed in.
 *
 * Safe to call from anywhere on the server. It reads a cookie, so a page that
 * calls it cannot be pre-built — which is correct: the pages that need to know
 * who is asking (chat, dashboard, admin) are never cached anyway (build plan
 * §3.3).
 */
export async function getSession(): Promise<Session | null> {
  try {
    const db = await getServerDbClient();
    const { data, error } = await db.auth.getClaims();

    if (error || !data?.claims) return null;

    const claims = data.claims;
    if (typeof claims.sub !== "string" || claims.sub.length === 0) return null;

    return {
      userId: claims.sub,
      email: typeof claims.email === "string" ? claims.email : null,
      role: typeof claims.role === "string" ? claims.role : "authenticated",
      isAnonymous: claims.is_anonymous === true,
      isAdmin: readAdminFlag(claims.app_metadata),
      expiresAt: typeof claims.exp === "number" ? claims.exp : 0,
    };
  } catch {
    // A pass we cannot read is not a pass. Treating a failure as "signed out"
    // is the safe direction: the worst outcome is that somebody is asked to
    // sign in again.
    return null;
  }
}

/**
 * The person asking, or a refusal.
 *
 * This is the first line of every function in `src/server/dal/`.
 */
export async function requireSession(): Promise<Session> {
  const session = await getSession();
  if (!session) throw new UnauthenticatedError();
  return session;
}

/**
 * The person asking, and they must be an administrator.
 *
 * Signed out gives "not signed in"; signed in but not an administrator gives
 * "not allowed". A page can then react differently to each.
 */
export async function requireAdmin(): Promise<Session> {
  const session = await requireSession();
  if (!session.isAdmin) throw new ForbiddenError();
  return session;
}

/**
 * The full account record, straight from the sign-in service.
 *
 * Slower than `getSession()` because it always asks over the network, so use it
 * only when the extra fields (created date, sign-in methods, verified email
 * stamp) are actually needed — the account settings screen, for example.
 */
export async function getUser(): Promise<User | null> {
  try {
    const db = await getServerDbClient();
    const { data, error } = await db.auth.getUser();
    if (error) return null;
    return data.user ?? null;
  } catch {
    return null;
  }
}

/** The full account record, or a refusal. */
export async function requireUser(): Promise<User> {
  const user = await getUser();
  if (!user) throw new UnauthenticatedError();
  return user;
}
