/**
 * Working out *which* listing, message or account a report is about.
 *
 * Plain English: the quickest way to report something is the Report control on
 * the thing itself, which fills this in and the person never sees it. But
 * people also arrive at the report page having copied a web address, or having
 * been sent a reference by somebody else, so this reads the identifier out of
 * whatever they pasted.
 *
 * Why a report always needs one: a report is about a *thing*. It is weighed
 * against other reports about the same thing, and the "one report about the
 * same thing per thirty days" rule counts against it. A complaint about nothing
 * in particular — including a complaint about HabitatSpot itself — is a
 * grievance, and the report page says so and links there.
 */

/** The shape of an identifier, wherever it appears in what was pasted. */
const IDENTIFIER =
  /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i;

/**
 * The identifier inside a pasted address, or `null` when there is not one.
 *
 * Accepts the bare identifier, a full web address containing it, and anything
 * with spaces or a trailing full stop around it — all three are what people
 * actually paste.
 */
export function extractTargetId(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const found = IDENTIFIER.exec(raw.trim());
  return found ? found[0].toLowerCase() : null;
}
