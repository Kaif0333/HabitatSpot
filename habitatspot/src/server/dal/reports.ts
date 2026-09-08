import { requireSession } from "@/server/auth/session";
import { getServerDbClient } from "@/server/db/client";
import { unwrap } from "@/server/db/result";
import type { TableRow } from "@/server/db/types";

/**
 * Reports — somebody flagged a listing, a message or an account.
 *
 * Reading is here. **Writing is not**, and that is deliberate: reporting works
 * when signed out (product spec §4, build plan §4.3), so it goes through the
 * database's own `submit_report()` function rather than through this folder.
 * Every function in this folder demands a session, and a signed-out report
 * would break that promise.
 */

export type Report = TableRow<"report">;

/** Every report this person raised, newest first. */
export async function listMyReports(): Promise<Report[]> {
  const session = await requireSession();
  const db = await getServerDbClient();

  return unwrap(
    "listMyReports",
    await db
      .from("report")
      .select("*")
      .eq("reporter_id", session.userId)
      .order("created_at", { ascending: false })
      .limit(100),
  );
}
