import { z } from "zod";

import { requireSession } from "@/server/auth/session";
import { getServerDbClient } from "@/server/db/client";
import { unwrap, unwrapMaybe } from "@/server/db/result";
import type { TableRow } from "@/server/db/types";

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
