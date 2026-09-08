import { requireSession } from "@/server/auth/session";
import { getServerDbClient } from "@/server/db/client";
import { unwrap, unwrapMaybe } from "@/server/db/result";
import type { TableRow } from "@/server/db/types";

/**
 * Consent records — what a person agreed to, when, and under which wording.
 *
 * Kept as a list rather than a single current value on purpose: if the wording
 * changes, we must be able to show what the wording said on the day somebody
 * agreed to it. Nothing here is ever overwritten or deleted; a change of mind
 * is a new row.
 */

export type Consent = TableRow<"consent">;

/** The most recent consent this person gave, or `null` if there is none yet. */
export async function getMyLatestConsent(): Promise<Consent | null> {
  const session = await requireSession();
  const db = await getServerDbClient();

  return unwrapMaybe(
    "getMyLatestConsent",
    await db
      .from("consent")
      .select("*")
      .eq("account_id", session.userId)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
  );
}

/** The whole history, newest first — shown in the privacy centre. */
export async function listMyConsents(): Promise<Consent[]> {
  const session = await requireSession();
  const db = await getServerDbClient();

  return unwrap(
    "listMyConsents",
    await db
      .from("consent")
      .select("*")
      .eq("account_id", session.userId)
      .order("created_at", { ascending: false })
      .limit(200),
  );
}
