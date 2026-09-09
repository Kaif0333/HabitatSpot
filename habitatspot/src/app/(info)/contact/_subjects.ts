/**
 * What a contact message can be about.
 *
 * Plain English: the reason is **picked from this list, never typed**, exactly
 * as it is on the report form. Two reasons for that. A person writing to us
 * does not have to invent a heading for their own problem, and the ticket desk
 * can sort a day's messages without reading every one of them first.
 *
 * The list lives here, in one place, so the form the visitor sees and the check
 * the server makes are reading the same six values. The route handler that
 * takes the message (`src/app/api/tickets/contact/route.ts`) imports
 * `isContactSubject` from this file rather than keeping a second copy.
 */

/** One thing a message can be about. */
export type ContactSubject = {
  /** The value stored on the ticket. Short, fixed, and never shown raw. */
  readonly id: string;
  /** The words on the form, and the ticket's subject line. */
  readonly label: string;
  /** The line under it, so nobody has to guess which one is theirs. */
  readonly help: string;
};

export const CONTACT_SUBJECTS: readonly ContactSubject[] = [
  {
    id: "using-the-site",
    label: "A question about using HabitatSpot",
    help: "Searching, messaging, saving something, or anything that is not behaving the way the help centre says it should.",
  },
  {
    id: "my-listing",
    label: "Help with a listing or a job I posted",
    help: "Editing it, taking it down, why it is not showing, or a Spotlight slot you have bought.",
  },
  {
    id: "account-or-billing",
    label: "My account, or something I have paid for",
    help: "Signing in, changing your email, a subscription, an invoice or a refund.",
  },
  {
    id: "press",
    label: "Press, or writing about us",
    help: "An interview, a quote, a correction to something already published, or the logo files.",
  },
  {
    id: "working-together",
    label: "Working together",
    help: "Advertising with us, an integration, or an offer to help build this.",
  },
  {
    id: "something-else",
    label: "Something else",
    help: "Anything that does not fit above. It still gets a number and it is still read.",
  },
];

/** True when a value is one of the six above. Used by the form and the server. */
export function isContactSubject(value: string | undefined): boolean {
  return CONTACT_SUBJECTS.some((subject) => subject.id === value);
}

/** The words to print for a value. Falls back to the plain "something else". */
export function contactSubjectLabel(value: string): string {
  return (
    CONTACT_SUBJECTS.find((subject) => subject.id === value)?.label ?? "Something else"
  );
}
