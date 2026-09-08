import { z } from "zod";

import { requireSession } from "@/server/auth/session";
import { getServerDbClient } from "@/server/db/client";
import { unwrap, unwrapMaybe } from "@/server/db/result";
import type { TableRow } from "@/server/db/types";

/**
 * Data requests — download my data, correct it, delete it, withdraw consent,
 * nominate somebody to act for me.
 *
 * These are rights, not favours: the privacy centre offers all five and they
 * are fulfilled in minutes, with a one-month promise on paper (product spec
 * §4.5). The row created here is the receipt.
 */

export type DataRequest = TableRow<"data_request">;

/**
 * What may be asked for. Written as a schema rather than a plain string so a
 * value that arrived from a form can never reach the database unchecked — the
 * one validator rule from `AGENTS.md`.
 */
const dataRequestKindSchema = z.enum([
  "download",
  "correct",
  "delete",
  "withdraw_consent",
  "nominate",
]);

const createDataRequestSchema = z.object({
  kind: dataRequestKindSchema,
  /** Free text from the person: what to correct, who to nominate. */
  note: z.string().trim().max(2000).optional(),
});

export type CreateDataRequestInput = z.input<typeof createDataRequestSchema>;

/** Every request this person has made, newest first. */
export async function listMyDataRequests(): Promise<DataRequest[]> {
  const session = await requireSession();
  const db = await getServerDbClient();

  return unwrap(
    "listMyDataRequests",
    await db
      .from("data_request")
      .select("*")
      .eq("account_id", session.userId)
      .order("created_at", { ascending: false })
      .limit(100),
  );
}

/**
 * Make a new request.
 *
 * The account it belongs to comes from the session, never from the form. A
 * browser that sends an `account_id` is ignored, because we never read one.
 */
export async function createDataRequest(
  input: CreateDataRequestInput,
): Promise<DataRequest | null> {
  const session = await requireSession();
  const { kind, note } = createDataRequestSchema.parse(input);
  const db = await getServerDbClient();

  return unwrapMaybe(
    "createDataRequest",
    await db
      .from("data_request")
      .insert({
        account_id: session.userId,
        kind,
        detail: note ? { note } : null,
      })
      .select("*")
      .maybeSingle(),
  );
}
