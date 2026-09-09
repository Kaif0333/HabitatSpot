import { headers as requestHeaders } from "next/headers";

import { REGION_HEADERS, isRegionClass, type RegionClass } from "@/lib/region";
import { getSession } from "@/server/auth/session";
import { getServiceDbClient } from "@/server/db/service";
import { callerKeyFrom } from "@/server/services/rateLimit";
import { HONEYPOT_FIELD, honeypotTripped } from "@/server/tickets/honeypot";
import type { TicketCaller, TicketGateway } from "@/server/dal/tickets";

/** Re-exported so a route handler has one place to import from. */
export { HONEYPOT_FIELD, honeypotTripped };

/**
 * The pieces every ticket route handler needs, written once.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * Why the whole trust desk is route handlers rather than server functions.
 *
 * Plain English: reporting has to work with nobody signed in, and the tracker
 * has to work with the reference alone. The database has no rule that lets a
 * signed-out visitor write a ticket or read one back — deliberately, because a
 * rule like that would be a rule a mistake could widen. The only way through is
 * the full-rights client, and that client is fenced into `src/app/api/**` by a
 * style rule and by a guard that throws.
 *
 * So this folder is that one door. It is also why the forms work with scripting
 * switched off: a plain `<form method="post" action="/api/tickets/report">`
 * reaches a route handler, and a person with no scripting still gets a ticket
 * number. A server function could not have done either.
 * ─────────────────────────────────────────────────────────────────────────────
 */

/** Who is asking, and everything the limits need to count them. */
export type Asker = {
  readonly caller: TicketCaller;
  readonly accountId: string | null;
  readonly addressKey: string | null;
  readonly regionClass: RegionClass;
};

/**
 * Work out who is asking — explicitly, in one place.
 *
 * Note that the anonymous path is chosen by name rather than by something being
 * absent. Reading a route handler tells you which of the two paths a request
 * took without having to reason about a missing value.
 */
export async function resolveAsker(): Promise<Asker> {
  const [session, headerList] = await Promise.all([getSession(), requestHeaders()]);
  const regionFromHeader = headerList.get(REGION_HEADERS.regionClass);

  return {
    caller: session
      ? { kind: "account", accountId: session.userId }
      : { kind: "anonymous" },
    accountId: session?.userId ?? null,
    addressKey: callerKeyFrom(headerList),
    regionClass: isRegionClass(regionFromHeader) ? regionFromHeader : "other",
  };
}

/** The door into the ticket tables. Built here and nowhere else. */
export function ticketGateway(caller: TicketCaller): TicketGateway {
  return { db: getServiceDbClient(), caller };
}

/**
 * Is this request coming from one of our own pages?
 *
 * A cheap, blunt guard against a form on somebody else's site posting here on a
 * visitor's behalf. Browsers send `Origin` on a form submission that changes
 * something, so a mismatch is a real signal. A request with no `Origin` at all
 * is allowed through, because the rate limits and the honeypot are the real
 * defence and refusing a complaint over a missing header would be worse.
 *
 * The name we compare against comes from the request's own headers first.
 * `request.url` cannot be trusted for this: the framework rewrites the host in
 * it, so a visitor on `127.0.0.1` is compared against `localhost` and every
 * honest form is refused. That mistake was found by a browser test, which is
 * exactly what browser tests are for.
 */
export function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true;

  let sent: string;
  try {
    sent = new URL(origin).host;
  } catch {
    return false;
  }

  const ours = new Set<string>();
  const forwarded = request.headers.get("x-forwarded-host");
  const host = request.headers.get("host");
  if (forwarded) ours.add(forwarded);
  if (host) ours.add(host);
  try {
    ours.add(new URL(request.url).host);
  } catch {
    // A request with no readable address of its own. The headers above are
    // what we go on.
  }

  return ours.has(sent);
}

/**
 * The body of a request, whether it arrived as a filled-in form or as data from
 * a page that is running scripts.
 *
 * Both are supported on purpose: the first is what a browser sends when
 * scripting is off, and the second is what our own form sends when it is on.
 */
export async function readBody(request: Request): Promise<Record<string, string>> {
  const type = request.headers.get("content-type") ?? "";

  if (type.includes("application/json")) {
    const parsed: unknown = await request.json().catch(() => null);
    if (!parsed || typeof parsed !== "object") return {};
    const out: Record<string, string> = {};
    for (const [name, value] of Object.entries(parsed as Record<string, unknown>)) {
      if (typeof value === "string") out[name] = value;
    }
    return out;
  }

  const form = await request.formData().catch(() => null);
  if (!form) return {};
  const out: Record<string, string> = {};
  for (const [name, value] of form.entries()) {
    if (typeof value === "string") out[name] = value;
  }
  return out;
}

/** True when the page that sent this is running scripts and wants data back. */
export function wantsData(request: Request): boolean {
  const accept = request.headers.get("accept") ?? "";
  return accept.includes("application/json");
}

/**
 * Where a form sends somebody back to when scripting is off.
 *
 * The address is written as a path rather than a whole web address, so the
 * visitor stays on whatever name they arrived under. Building an absolute one
 * from `request.url` would move somebody from `127.0.0.1` to `localhost` — a
 * different site as far as a browser's cookies are concerned.
 */
export function backTo(request: Request, path: string, query: Record<string, string>): Response {
  const parameters = new URLSearchParams();
  for (const [name, value] of Object.entries(query)) {
    if (value) parameters.set(name, value);
  }
  const search = parameters.toString();

  // 303 so the browser follows with a plain read rather than repeating the post.
  return new Response(null, {
    status: 303,
    headers: { location: search ? `${path}?${search}` : path },
  });
}
