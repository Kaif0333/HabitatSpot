/**
 * The invisible field a person never sees and a script fills in anyway.
 *
 * Plain English: one line of defence that costs nothing, needs no outside
 * company and cannot fail for a real person. The form carries a field that is
 * hidden from people and left empty by them. A script that fills in every field
 * it can find fills this one too, and that is the whole tell.
 *
 * It sits here rather than beside the route handlers so that a page can name
 * the field without importing anything from the folder that holds the
 * full-rights database client.
 */

/** The field name. Dull on purpose — a script should want to fill it in. */
export const HONEYPOT_FIELD = "company_website";

/** True when the field came back with something in it, so this was not a person. */
export function honeypotTripped(body: Record<string, string>): boolean {
  return (body[HONEYPOT_FIELD] ?? "").trim().length > 0;
}
