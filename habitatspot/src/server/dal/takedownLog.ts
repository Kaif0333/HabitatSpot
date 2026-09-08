import { z } from "zod";

import { requireAdmin } from "@/server/auth/session";
import { getServerDbClient } from "@/server/db/client";
import { unwrap } from "@/server/db/result";
import type { TableRow } from "@/server/db/types";

/**
 * The takedown log — legal orders, and what we did about each.
 *
 * Reading only, and administrators only. Rows are written by the database's own
 * `record_takedown()` function, which also writes the audit row in the same
 * transaction.
 *
 * Why each row carries a hash of the row before it: it makes the list
 * tamper-evident. If somebody removed an entry, every later row's hash would
 * stop matching, so a missing entry can be spotted rather than merely hoped
 * against. `verifyTakedownChain()` below is what does the spotting.
 */

export type TakedownEntry = TableRow<"takedown_log">;

const listSchema = z.object({
  limit: z.number().int().min(1).max(500).default(100),
});

export type ListTakedownLogInput = z.input<typeof listSchema>;

/** The most recent orders, newest first. */
export async function listTakedownLog(
  input: ListTakedownLogInput = {},
): Promise<TakedownEntry[]> {
  await requireAdmin();
  const { limit } = listSchema.parse(input);
  const db = await getServerDbClient();

  return unwrap(
    "listTakedownLog",
    await db
      .from("takedown_log")
      .select("*")
      .order("seq", { ascending: false })
      .limit(limit),
  );
}

/**
 * Checks that the chain has no gaps: every row must point at the row before it.
 *
 * Returns the positions where the chain breaks. An empty list means the log is
 * intact as far as we can see.
 */
export async function verifyTakedownChain(): Promise<number[]> {
  await requireAdmin();
  const db = await getServerDbClient();

  const rows = unwrap(
    "verifyTakedownChain",
    await db
      .from("takedown_log")
      .select("seq, row_hash, previous_hash")
      .order("seq", { ascending: true }),
  );

  const broken: number[] = [];
  let expectedPrevious: string | null = null;

  for (const row of rows) {
    if (row.previous_hash !== expectedPrevious) broken.push(row.seq);
    expectedPrevious = row.row_hash;
  }

  return broken;
}
