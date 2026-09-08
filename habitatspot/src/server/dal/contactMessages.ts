import { requireSession } from "@/server/auth/session";
import { getServerDbClient } from "@/server/db/client";
import { unwrap } from "@/server/db/result";
import type { TableRow } from "@/server/db/types";

/**
 * Contact-form messages.
 *
 * A message from the contact form always creates a ticket, and the ticket is
 * what carries the person's id. So "my messages" is worked out from "my
 * tickets" rather than from the message itself — which is also why a message
 * sent while signed out is simply not listed here. It still exists, and its
 * tracker reference still works on the public tracker page.
 *
 * Sending a message is not in this folder for the same reason as reporting: it
 * works signed out, and every function here demands a session.
 */

export type ContactMessage = TableRow<"contact_message">;

/** Every contact-form message this person sent while signed in, newest first. */
export async function listMyContactMessages(): Promise<ContactMessage[]> {
  const session = await requireSession();
  const db = await getServerDbClient();

  const myContactTickets = unwrap(
    "listMyContactMessages (tickets)",
    await db
      .from("ticket")
      .select("id")
      .eq("raised_by", session.userId)
      .eq("kind", "contact"),
  );

  const ticketIds = myContactTickets.map((row) => row.id);
  if (ticketIds.length === 0) return [];

  return unwrap(
    "listMyContactMessages",
    await db
      .from("contact_message")
      .select("*")
      .in("ticket_id", ticketIds)
      .order("created_at", { ascending: false })
      .limit(100),
  );
}
