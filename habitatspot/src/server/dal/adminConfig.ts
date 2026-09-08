import { z } from "zod";

import { requireAdmin } from "@/server/auth/session";
import { getServerDbClient } from "@/server/db/client";
import { unwrap, unwrapMaybe } from "@/server/db/result";
import type { Json, TableRow } from "@/server/db/types";

/**
 * Settings an administrator can change without a deployment: feature switches,
 * price anchors, rule thresholds, the named grievance officer.
 *
 * Every function starts with `requireAdmin()`, which starts with
 * `requireSession()` — so a signed-out caller is refused for being signed out,
 * and a signed-in caller who is not an administrator is refused for not being
 * one. Two different answers, because a page reacts differently to each.
 */

export type AdminConfigRow = TableRow<"admin_config">;

const configKeySchema = z
  .string()
  .trim()
  .min(1)
  .max(100)
  .regex(/^[a-z0-9_.]+$/, "A setting name is lower-case letters, numbers, dots and underscores.");

/** Every setting, in name order. */
export async function listAdminConfig(): Promise<AdminConfigRow[]> {
  await requireAdmin();
  const db = await getServerDbClient();

  return unwrap(
    "listAdminConfig",
    await db.from("admin_config").select("*").order("key", { ascending: true }),
  );
}

/** One setting, or `null` when it has never been set. */
export async function getAdminConfig(key: string): Promise<AdminConfigRow | null> {
  await requireAdmin();
  const name = configKeySchema.parse(key);
  const db = await getServerDbClient();

  return unwrapMaybe(
    "getAdminConfig",
    await db.from("admin_config").select("*").eq("key", name).maybeSingle(),
  );
}

/**
 * Change a setting.
 *
 * Who changed it is taken from the session, never from the form. The audit row
 * is written by the database in the same transaction (build plan §4.2, rule 5),
 * so a change without a record is impossible.
 */
export async function setAdminConfig(
  key: string,
  value: Json,
): Promise<AdminConfigRow | null> {
  const session = await requireAdmin();
  const name = configKeySchema.parse(key);
  const db = await getServerDbClient();

  return unwrapMaybe(
    "setAdminConfig",
    await db
      .from("admin_config")
      .upsert(
        {
          key: name,
          value,
          updated_at: new Date().toISOString(),
          updated_by: session.userId,
        },
        { onConflict: "key" },
      )
      .select("*")
      .maybeSingle(),
  );
}
