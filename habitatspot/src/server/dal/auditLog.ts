import { z } from "zod";

import { requireAdmin } from "@/server/auth/session";
import { getServerDbClient } from "@/server/db/client";
import { unwrap } from "@/server/db/result";
import type { TableRow } from "@/server/db/types";

/**
 * The audit log — every automated and manual action, with who, what, when, why
 * and the before-and-after.
 *
 * Reading only. **Nothing in the application ever writes here**, not even an
 * administrator: rows are written by the database's own functions in the same
 * transaction as the action they record, and the table has no update or delete
 * rule for anybody (build plan §4.1). An action without a record is impossible;
 * so is quietly editing one afterwards.
 */

export type AuditEntry = TableRow<"audit_log">;

const listSchema = z.object({
  /** How many rows to show. Kept small so the admin page stays fast. */
  limit: z.number().int().min(1).max(200).default(50),
  /** Show only entries about one thing — a listing, an account, a ticket. */
  targetId: z.string().trim().min(1).max(200).optional(),
});

export type ListAuditLogInput = z.input<typeof listSchema>;

/** The most recent entries, newest first. */
export async function listAuditLog(
  input: ListAuditLogInput = {},
): Promise<AuditEntry[]> {
  await requireAdmin();
  const { limit, targetId } = listSchema.parse(input);
  const db = await getServerDbClient();

  let query = db
    .from("audit_log")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(limit);

  if (targetId) query = query.eq("target_id", targetId);

  return unwrap("listAuditLog", await query);
}
