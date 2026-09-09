import { z } from "zod";

import { UnauthenticatedError } from "@/server/auth/errors";
import { requireSession } from "@/server/auth/session";
import { getServerDbClient } from "@/server/db/client";
import type { DbClient } from "@/server/db/client";
import { unwrap, unwrapMaybe } from "@/server/db/result";
import type { TableRow, TicketKind, TicketStatus } from "@/server/db/types";
import { normaliseTicketReference } from "@/server/tickets/reference";
import { ticketCategoryLabel, type PublicTicket } from "@/server/tickets/timeline";

/**
 * Tickets — the record of every report, contact message and grievance.
 *
 * The rule this whole folder follows, without exception: **the first line of
 * every function is `await requireSession()`**. A test in `tests/unit` calls
 * each of them with nobody signed in and fails the build unless every one of
 * them refuses. That is what stops "is this person allowed?" from ever being
 * forgotten in a hurry.
 *
 * The database's own rules refuse the same requests a second time, from the
 * other side. Two locks, because this one matters.
 *
 * The second half of this file, below the thick line, is the one deliberate
 * exception in the whole project: the signed-out path that reporting and the
 * public tracker are built on. It refuses just as hard, but it refuses on a
 * caller that a route handler has already worked out rather than on a session.
 * Read the note there before adding anything to it.
 */

export type Ticket = TableRow<"ticket">;

/** A public tracker reference, as printed on the acknowledgement email. */
const trackerIdSchema = z
  .string()
  .trim()
  .min(6)
  .max(32)
  .regex(/^[A-Za-z0-9-]+$/, "A tracker reference is letters, numbers and dashes.");

/** Every ticket this person raised, newest first. */
export async function listMyTickets(): Promise<Ticket[]> {
  const session = await requireSession();
  const db = await getServerDbClient();

  return unwrap(
    "listMyTickets",
    await db
      .from("ticket")
      .select("*")
      .eq("raised_by", session.userId)
      .order("created_at", { ascending: false })
      .limit(100),
  );
}

/**
 * One of this person's tickets, by its public reference.
 *
 * Returns `null` rather than throwing when there is no match, so a page can
 * show its "we cannot find that reference" screen without treating an ordinary
 * typing mistake as an error.
 */
export async function getMyTicket(trackerId: string): Promise<Ticket | null> {
  const session = await requireSession();
  const reference = trackerIdSchema.parse(trackerId);
  const db = await getServerDbClient();

  return unwrapMaybe(
    "getMyTicket",
    await db
      .from("ticket")
      .select("*")
      .eq("tracker_id", reference)
      .eq("raised_by", session.userId)
      .maybeSingle(),
  );
}

/* ═════════════════════════════════════════════════════════════════════════════
 * The signed-out path
 *
 * READ THIS BEFORE ADDING ANYTHING BELOW THIS LINE.
 *
 * Everything above resolves the session itself and refuses without one. The
 * four functions below cannot do that, because the whole point of them is that
 * **reporting works when nobody is signed in** (product specification, section
 * 3.10) and **the tracker works with the reference alone** (site plan, page
 * 52). Somebody who has just been cheated very often has no account and never
 * will have one.
 *
 * So they take a "gateway" instead: a database client, and a caller that has
 * already been worked out — either an account, or the anonymous path chosen on
 * purpose. Three things follow from that, and none of them is optional:
 *
 *  1. **A gateway is required.** Called with nothing, each one refuses exactly
 *     the way every other function in this folder refuses. There is no "no
 *     caller" case that quietly writes a row.
 *  2. **Only our own route handlers may build one.** The database has no rule
 *     letting a signed-out visitor write a ticket, so the client inside a
 *     gateway is the full-rights one — and that client may only be reached from
 *     `src/app/api/**`, kept there by a style rule and by a guard that throws.
 *     `src/app/api/tickets/**` is the only place in the project that builds one.
 *  3. **The anonymous path is written down, not assumed.** A caller says
 *     `{ kind: "anonymous" }` in one word, so reading a route handler tells you
 *     at once which path a request took.
 * ═══════════════════════════════════════════════════════════════════════════ */

/** Who is raising or reading a ticket, worked out before anything is written. */
export type TicketCaller =
  | { readonly kind: "account"; readonly accountId: string }
  | { readonly kind: "anonymous" };

/** The door the signed-out paths come through. Built only in a route handler. */
export type TicketGateway = {
  /** A client with rights the ordinary session client does not have. */
  readonly db: DbClient;
  /** The account, or the anonymous path, chosen explicitly. */
  readonly caller: TicketCaller;
};

/**
 * No gateway, no write. Refuses in the same words as every other function here,
 * so the folder-wide test that calls each one with nothing still means what it
 * says.
 */
function requireGateway(gateway: TicketGateway | undefined): TicketGateway {
  if (!gateway?.db || !gateway.caller) throw new UnauthenticatedError();
  return gateway;
}

/** The account id to store, or `null` for a complaint filed while signed out. */
function accountIdOf(caller: TicketCaller): string | null {
  return caller.kind === "account" ? caller.accountId : null;
}

/** What a new ticket needs, whichever kind it is. */
const newTicketSchema = z.object({
  kind: z.enum(["report", "contact", "grievance"]),
  /** The reason or complaint type. Picked from a fixed list, never typed. */
  category: z.string().trim().min(1).max(60),
  /** A short line naming what it is about. Never the person's own words. */
  subject: z.string().trim().min(1).max(200),
  acknowledgeDueAt: z.string().min(1),
  resolveDueAt: z.string().min(1),
});

/**
 * The few columns a write reads back, and the few the tracker page may see.
 *
 * Written out as types because the database library works the shape of a query
 * out from the text of the query, and a helper standing between the two loses
 * it. Naming them here keeps the compiler checking that these columns exist and
 * makes "what does the tracker page get to see?" a question with a written
 * answer.
 */
type WrittenTicket = Pick<Ticket, "id" | "tracker_id" | "created_at" | "acknowledged_at">;

type TrackerRow = Pick<
  Ticket,
  | "tracker_id"
  | "kind"
  | "category"
  | "status"
  | "created_at"
  | "acknowledged_at"
  | "resolve_due_at"
  | "resolved_at"
  | "outcome"
>;

/** What comes back the instant a ticket exists. */
export type TicketReceipt = {
  /** The row's own id, for the rows that hang off it. */
  readonly id: string;
  /** The reference the person keeps. */
  readonly reference: string;
  readonly createdAt: string;
  readonly acknowledgedAt: string | null;
};

/** One ticket as the tracker page sees it, or `null` when there is nothing to show. */
export async function findTicketByReference(
  _gateway?: TicketGateway,
  reference?: string,
): Promise<PublicTicket | null> {
  const tidy = normaliseTicketReference(reference);
  // Not a reference at all. Answered exactly like "no such ticket", because the
  // difference between the two would tell a stranger which references exist.
  if (!tidy) return null;

  // The tracker is read the way a stranger reads it: through the ordinary
  // client and the database's own `ticket_public_status` function (migration
  // 003), which hands back only the nine columns a tracker page may show and
  // nothing else. The full-rights key is never needed to look a ticket up, so
  // this page keeps working on a machine that does not hold it.
  const db = await getServerDbClient();
  const row: TrackerRow | null = unwrapMaybe(
    "findTicketByReference",
    await db.rpc("ticket_public_status", { p_tracker: tidy }).maybeSingle(),
  );
  if (!row) return null;

  const kind = row.kind as TicketKind;
  return {
    reference: row.tracker_id,
    kind,
    categoryLabel: ticketCategoryLabel(kind, row.category),
    status: row.status as TicketStatus,
    createdAt: row.created_at,
    acknowledgedAt: row.acknowledged_at,
    resolveDueAt: row.resolve_due_at,
    resolvedAt: row.resolved_at,
    outcome: row.outcome,
  };
}

/** What a report needs on top of its ticket. */
const newReportSchema = z.object({
  targetType: z.enum(["listing", "message", "conversation", "account"]),
  targetId: z.uuid(),
  category: z.string().trim().min(1).max(60),
  /** The person's own words. Optional, and it never leaves the database. */
  detail: z.string().trim().max(2000).optional(),
  /** Groups reports that look like one person using several accounts. */
  clusterId: z.string().trim().max(128).optional(),
});

export type NewReportInput = z.input<typeof newReportSchema> & {
  readonly ticket: z.input<typeof newTicketSchema>;
};

/**
 * File a report: one ticket, and one report row hanging off it.
 *
 * The ticket is marked acknowledged the moment it exists, because the reference
 * handed straight back to the person on screen *is* the acknowledgement. The
 * law allows twenty-four hours for it; this takes the same second.
 */
export async function createReportTicket(
  gateway?: TicketGateway,
  input?: NewReportInput,
): Promise<TicketReceipt> {
  const { db, caller } = requireGateway(gateway);
  if (!input) throw new UnauthenticatedError();

  const ticketInput = newTicketSchema.parse({ ...input.ticket, kind: "report" });
  const report = newReportSchema.parse(input);
  const accountId = accountIdOf(caller);

  const ticket: WrittenTicket | null = unwrapMaybe(
    "createReportTicket.ticket",
    await db
      .from("ticket")
      .insert({
        kind: "report",
        category: ticketInput.category,
        subject: ticketInput.subject,
        status: "acknowledged",
        acknowledged_at: new Date().toISOString(),
        acknowledge_due_at: ticketInput.acknowledgeDueAt,
        resolve_due_at: ticketInput.resolveDueAt,
        raised_by: accountId,
      })
      .select("id, tracker_id, created_at, acknowledged_at")
      .single(),
  );
  // A write that comes back with nothing is a failure wearing a success's
  // clothes. Never carry on from one.
  if (!ticket) throw new Error("The report was not written.");

  // If this second write fails, the person still has their reference and we
  // still have the complaint on the ticket. Losing the report row would be bad;
  // losing the whole complaint because of it would be worse.
  unwrap(
    "createReportTicket.report",
    await db
      .from("report")
      .insert({
        ticket_id: ticket.id,
        target_type: report.targetType,
        target_id: report.targetId,
        reporter_id: accountId,
        category: report.category,
        detail: report.detail ?? null,
        cluster_id: report.clusterId ?? null,
      })
      .select("id"),
  );

  return {
    id: ticket.id,
    reference: ticket.tracker_id,
    createdAt: ticket.created_at,
    acknowledgedAt: ticket.acknowledged_at,
  };
}

/** What a grievance needs on top of its ticket: a way to answer it. */
const newGrievanceSchema = z.object({
  name: z.string().trim().min(1).max(120),
  email: z.email().max(320),
  /** What happened, in the person's own words. */
  body: z.string().trim().min(1).max(5000),
  regionClass: z.enum(["eu", "uk", "us", "other"]).default("other"),
});

export type NewGrievanceInput = z.input<typeof newGrievanceSchema> & {
  readonly ticket: z.input<typeof newTicketSchema>;
};

/**
 * File a complaint with the grievance officer: one ticket, and one message
 * carrying the address we answer to.
 *
 * A grievance keeps the sender's email, because a complaint nobody can answer
 * is not a complaint. A report does not — see the route handler for why.
 */
export async function createGrievanceTicket(
  gateway?: TicketGateway,
  input?: NewGrievanceInput,
): Promise<TicketReceipt> {
  const { db, caller } = requireGateway(gateway);
  if (!input) throw new UnauthenticatedError();

  const ticketInput = newTicketSchema.parse({ ...input.ticket, kind: "grievance" });
  const message = newGrievanceSchema.parse(input);

  const ticket: WrittenTicket | null = unwrapMaybe(
    "createGrievanceTicket.ticket",
    await db
      .from("ticket")
      .insert({
        kind: "grievance",
        category: ticketInput.category,
        subject: ticketInput.subject,
        status: "acknowledged",
        acknowledged_at: new Date().toISOString(),
        acknowledge_due_at: ticketInput.acknowledgeDueAt,
        resolve_due_at: ticketInput.resolveDueAt,
        raised_by: accountIdOf(caller),
      })
      .select("id, tracker_id, created_at, acknowledged_at")
      .single(),
  );
  if (!ticket) throw new Error("The complaint was not written.");

  unwrap(
    "createGrievanceTicket.message",
    await db
      .from("contact_message")
      .insert({
        ticket_id: ticket.id,
        name: message.name,
        email: message.email,
        subject: ticketInput.subject,
        body: message.body,
        region_class: message.regionClass ?? "other",
      })
      .select("id"),
  );

  return {
    id: ticket.id,
    reference: ticket.tracker_id,
    createdAt: ticket.created_at,
    acknowledgedAt: ticket.acknowledged_at,
  };
}

/** Something more to say about a complaint that already has a reference. */
const ticketNoteSchema = z.object({
  reference: z.string(),
  name: z.string().trim().min(1).max(120),
  email: z.email().max(320),
  body: z.string().trim().min(1).max(5000),
  regionClass: z.enum(["eu", "uk", "us", "other"]).default("other"),
});

export type TicketNoteInput = z.input<typeof ticketNoteSchema>;

/**
 * Add information to a complaint that already exists.
 *
 * Returns `false` when the reference matches nothing — never a different kind
 * of failure, so an unknown reference cannot be told apart from a known one by
 * whoever is asking.
 */
export async function addTicketNote(
  gateway?: TicketGateway,
  input?: TicketNoteInput,
): Promise<boolean> {
  const { db } = requireGateway(gateway);
  if (!input) throw new UnauthenticatedError();

  const note = ticketNoteSchema.parse(input);
  const tidy = normaliseTicketReference(note.reference);
  if (!tidy) return false;

  const ticket: Pick<Ticket, "id"> | null = unwrapMaybe(
    "addTicketNote.ticket",
    await db.from("ticket").select("id").eq("tracker_id", tidy).maybeSingle(),
  );
  if (!ticket) return false;

  unwrap(
    "addTicketNote.message",
    await db
      .from("contact_message")
      .insert({
        ticket_id: ticket.id,
        name: note.name,
        email: note.email,
        subject: `More about ${tidy}`,
        body: note.body,
        region_class: note.regionClass ?? "other",
      })
      .select("id"),
  );

  return true;
}
