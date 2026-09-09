import { findTicketByReference } from "@/server/dal/tickets";
import { consumeLimit, isRateLimited } from "@/server/rules/limits";
import { addToTicket } from "@/server/tickets/intake";
import { publicTimeline } from "@/server/tickets/timeline";

import {
  backTo,
  honeypotTripped,
  isSameOrigin,
  readBody,
  resolveAsker,
  ticketGateway,
  wantsData,
} from "../_shared";

/**
 * One complaint, by its reference.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * The one rule that governs this whole file: **an unknown reference must be
 * indistinguishable from a known one that this caller may not see.**
 *
 * So there is exactly one shape of answer for "nothing to show" — the same
 * words, the same `found: false`, and the same `200 OK`. Not a 404, because a
 * different status code is itself an answer: somebody could walk through
 * references and learn which ones exist from the status alone. The tracker page
 * shows the same screen for both, for the same reason.
 *
 * What the answer contains is also deliberately thin: where the complaint has
 * got to and when, and nothing else. No reporter, no email, and never the words
 * the person typed. The web address is the secret here, and a secret that can
 * be forwarded by mistake must not carry anything private.
 * ─────────────────────────────────────────────────────────────────────────────
 */

/** The single "nothing to show" answer. Used for every reason there could be. */
function nothingToShow() {
  return Response.json({ found: false }, { status: 200 });
}

export async function GET(request: Request, { params }: RouteContext<"/api/tickets/[tracker]">) {
  const { tracker } = await params;

  // Sixty reads a minute **for one reference**, rather than per visitor.
  //
  // Why not per visitor: the tracker page reads this on the visitor's behalf,
  // from our own server, so every one of those requests looks like the same
  // address and one busy minute would shut the page for everybody. Counting per
  // reference protects the thing that could actually be attacked — somebody
  // hammering one complaint — and is generous for a person, who reloads a
  // status page a handful of times at most.
  //
  // The day the page reads the database directly, through a database function
  // that may be called by a signed-out visitor, this goes back to being counted
  // per address like every other route.
  const allowed = await consumeLimit("api_route", { addressKey: `ticket:${tracker}` });
  if (!allowed.ok) {
    return Response.json({ found: false }, { status: 429 });
  }

  // A tracker read needs no gateway: it goes through the ordinary client and
  // the database's own public-status function, exactly as a stranger would.
  const ticket = await findTicketByReference(undefined, tracker);
  if (!ticket) return nothingToShow();

  return Response.json({
    found: true,
    ticket: {
      reference: ticket.reference,
      kind: ticket.kind,
      about: ticket.categoryLabel,
      status: ticket.status,
      resolveDueAt: ticket.resolveDueAt,
      outcome: ticket.outcome,
    },
    steps: publicTimeline(ticket),
  });
}

/**
 * Adding information to a complaint.
 *
 * Answers the same way whether the reference is real or not — see the note at
 * the top of this file.
 */
export async function POST(request: Request, { params }: RouteContext<"/api/tickets/[tracker]">) {
  const { tracker } = await params;
  const body = await readBody(request);
  const asJson = wantsData(request);
  const backToTracker = (query: Record<string, string>) =>
    backTo(request, `/trust/grievance/${encodeURIComponent(tracker)}`, query);

  if (!isSameOrigin(request)) {
    return asJson
      ? Response.json({ ok: false, message: "Send this from the tracker page." }, { status: 403 })
      : backToTracker({ problem: "origin" });
  }

  if (honeypotTripped(body)) {
    return asJson ? Response.json({ ok: true }) : backToTracker({ added: "1" });
  }

  const asker = await resolveAsker();

  const outcome = await addToTicket({
    gateway: ticketGateway(asker.caller),
    accountId: asker.accountId,
    addressKey: asker.addressKey,
    regionClass: asker.regionClass,
    note: {
      reference: tracker,
      name: (body.name ?? "").trim(),
      email: (body.email ?? "").trim(),
      body: (body.body ?? "").trim(),
    },
  });

  if (isRateLimited(outcome)) {
    return asJson
      ? Response.json({ ok: false, message: outcome.message }, { status: 429 })
      : backToTracker({ problem: "limit" });
  }

  if (!outcome.ok) {
    return asJson
      ? Response.json({ ok: false, message: outcome.message }, { status: 400 })
      : backToTracker({ problem: outcome.reason });
  }

  return asJson ? Response.json({ ok: true }) : backToTracker({ added: "1" });
}
