"use server";

/**
 * Saving a privacy choice.
 *
 * Plain English: this is the only code on the site that writes a consent
 * answer, and it refuses outright to write anything for a visitor who is not
 * signed in. That is the promise in the spec — nothing is stored for an
 * anonymous visitor — expressed as a locked door rather than as a habit.
 *
 * Two things are written when somebody does answer:
 *
 *  1. a cookie on their device, so the question is not asked again; and
 *  2. a row in the `consent` table, which is the record of what they agreed
 *     to and under which wording. That row is never edited and never deleted:
 *     changing your mind adds a new row, so we can always show what the
 *     screen said on the day somebody answered.
 */

import { createHash } from "node:crypto";
import { cookies, headers } from "next/headers";
import { z } from "zod";

import { REGION_COOKIES, REGION_HEADERS, isRegionClass, type RegionClass } from "@/lib/region";
import { getSession } from "@/server/auth/session";
import { getServerDbClient } from "@/server/db/client";

import {
  CONSENT_COOKIE,
  CONSENT_COOKIE_SECONDS,
  CONSENT_VERSION,
  formatConsentCookie,
  type ConsentChoices,
  type ConsentRecord,
} from "./policy";

/** The header the proxy attaches: a one-way key made from the address. */
const CLIENT_KEY_HEADER = "x-hs-client-key";

/**
 * What a caller may send. Nothing is optional and nothing defaults to `true`,
 * so "I forgot to send the switch" can never read as a yes.
 */
const choicesSchema = z.object({
  analytics: z.boolean(),
});

/** What the browser gets back. Never an exception: a refusal is a value. */
export type SaveConsentResult =
  | { readonly ok: true; readonly choices: ConsentChoices }
  | {
      readonly ok: false;
      readonly reason: "signed-out" | "not-understood" | "could-not-save";
    };

/**
 * The `consent` table wants a SHA-256 fingerprint or nothing at all — the
 * column refuses anything that is not sixty-four hexadecimal characters, so a
 * real address cannot be put there even by mistake. What we hash is the
 * proxy's key, which is itself already a salted one-way value, so the address
 * is two steps away and cannot be recovered from the row.
 */
function fingerprint(clientKey: string | null): string | null {
  if (!clientKey) return null;
  return createHash("sha256").update(clientKey).digest("hex");
}

/** Which privacy rules were on screen when they answered. */
function regionClassFrom(
  headerList: Headers,
  read: (name: string) => string | undefined,
): RegionClass {
  const fromHeader = headerList.get(REGION_HEADERS.regionClass);
  if (isRegionClass(fromHeader)) return fromHeader;

  const fromCookie = read(REGION_COOKIES.regionClass);
  if (isRegionClass(fromCookie)) return fromCookie;

  return "other";
}

/**
 * Save a privacy choice.
 *
 * Note the order: the session is resolved first, before anything is read,
 * parsed or written. A signed-out visitor leaves here having stored nothing.
 */
export async function saveConsentChoices(input: unknown): Promise<SaveConsentResult> {
  const session = await getSession();
  if (!session) {
    // Not an error, and not a nag. There is nothing to store for somebody who
    // is not signed in, so there was nothing to save.
    return { ok: false, reason: "signed-out" };
  }

  const parsed = choicesSchema.safeParse(input);
  if (!parsed.success) return { ok: false, reason: "not-understood" };

  const [cookieStore, headerList] = await Promise.all([cookies(), headers()]);
  const read = (name: string) => cookieStore.get(name)?.value;

  const record: ConsentRecord = {
    version: CONSENT_VERSION,
    choices: parsed.data,
    decidedAt: new Date().toISOString(),
  };

  // The record of what was agreed, first. If this fails we do not write the
  // cookie either, because a device that thinks the question is answered when
  // nothing was recorded is the one state we must never end up in.
  //
  // Note for a later ticket: every other form on the site writes through a
  // database function rather than touching a table. There is no consent
  // function in migration 001, so this write is direct; see the report.
  try {
    const db = await getServerDbClient();
    const { error } = await db.from("consent").insert({
      account_id: session.userId,
      version: record.version,
      choices: { ...record.choices },
      region_class: regionClassFrom(headerList, read),
      ip_hash: fingerprint(headerList.get(CLIENT_KEY_HEADER)),
    });
    if (error) return { ok: false, reason: "could-not-save" };
  } catch {
    return { ok: false, reason: "could-not-save" };
  }

  cookieStore.set({
    name: CONSENT_COOKIE,
    value: formatConsentCookie(record),
    // No script needs to read this; only our own server does.
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: CONSENT_COOKIE_SECONDS,
  });

  return { ok: true, choices: record.choices };
}
