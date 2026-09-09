import { z } from "zod";

/**
 * The ticket reference — the number a person keeps.
 *
 * Plain English: a ticket reference looks like `HS-3F9A1C7B2D`. It is made by
 * the database, from random letters and numbers, and never by counting. Two
 * reasons, both of which matter more than they look:
 *
 *  · a counting number ("complaint 41") tells a stranger how many complaints we
 *    have had, which is nobody's business but ours;
 *  · a counting number can be guessed. Somebody could type 42 and read the next
 *    person's complaint. Ten random characters cannot be walked through.
 *
 * The reference is also the only key the tracker page needs — no account, no
 * password. That is deliberate: the person who was scammed is very often not
 * signed in and never will be. It also means **the web address is the secret**,
 * so the tracker page is never listed in a search engine and shows nothing that
 * would embarrass anybody if the link were forwarded.
 */

/** What a reference always looks like. */
const REFERENCE_PATTERN = /^HS-[0-9A-F]{10}$/;

/**
 * Reads a reference the way a person typed it.
 *
 * People paste with spaces, in lower case, and sometimes leave the "HS-" off
 * because it is on every line of the email. All three are accepted and tidied
 * up; anything else is refused. `null` means "this is not a reference", and the
 * caller must treat that exactly like "we have nothing to show" — never like a
 * different kind of failure, because the difference would tell a stranger
 * whether a reference exists.
 */
export function normaliseTicketReference(raw: unknown): string | null {
  if (typeof raw !== "string") return null;

  const tidied = raw.trim().replace(/\s+/g, "").toUpperCase();
  const withPrefix = tidied.startsWith("HS-")
    ? tidied
    : /^[0-9A-F]{10}$/.test(tidied)
      ? `HS-${tidied}`
      : tidied;

  return REFERENCE_PATTERN.test(withPrefix) ? withPrefix : null;
}

/** True when this is a reference we could have issued. */
export function looksLikeTicketReference(raw: unknown): boolean {
  return normaliseTicketReference(raw) !== null;
}

/**
 * The schema route handlers use. It tidies first, then insists, so a caller
 * gets one answer for "not a reference" whatever shape the mistake took.
 */
export const ticketReferenceSchema = z
  .string()
  .max(40, "That is longer than any ticket reference.")
  .transform((value) => normaliseTicketReference(value))
  .refine((value): value is string => value !== null, {
    message: "A ticket reference looks like HS-3F9A1C7B2D.",
  });
