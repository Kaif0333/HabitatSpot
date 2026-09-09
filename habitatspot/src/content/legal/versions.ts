/**
 * The version history of all six legal documents, in one place.
 *
 * Plain English: nothing on these pages is ever quietly rewritten. Every time
 * a document changes, a line is added here saying what changed and on what
 * day, and that line is printed at the bottom of the document itself. A reader
 * can see the whole history without asking us for it.
 *
 * HOW TO CHANGE A DOCUMENT
 *
 *  1. Edit the words in the document's own file.
 *  2. Add a new entry to the top of that document's list below.
 *  3. Decide whether the change is **material** — does it change what somebody
 *     agreed to, or what we do with their information? A clearer sentence is
 *     not material. A new reason we keep data is.
 *  4. A material change owes everyone with an account an email. Leave
 *     `emailedOn` as null until the email really goes out, and then put the
 *     date in. If no email is owed — the very first publication, when there is
 *     nobody to tell — say so in `noEmailBecause` instead.
 *
 * `materialChangesAwaitingEmail()` is the queue that email is sent from, so a
 * material change cannot be published and then forgotten.
 */

import type { IsoDate, LegalDocSlug, LegalVersion } from "./types";
import { LEGAL_DOC_SLUGS } from "./types";

/** The day all six documents were first published. */
export const FIRST_PUBLISHED: IsoDate = "2026-09-08";

/** Why the first publication owed nobody an email. */
const FIRST_PUBLICATION =
  "First publication. The site was not open to anybody yet, so there was no one to tell.";

/**
 * Every version, newest first, per document.
 *
 * The wording differs per document on purpose: "what changed" is only useful
 * if it says what actually changed on that page.
 */
export const LEGAL_VERSIONS: Record<LegalDocSlug, readonly LegalVersion[]> = {
  terms: [
    {
      version: "1.0",
      date: FIRST_PUBLISHED,
      summary:
        "First published. Sets out that HabitatSpot is an advertising medium and not a broker, agent, promoter or employer; that money never moves between users through the site; what may not be posted; the permission you give us to display your listing; the 18-and-over rule; how an account ends; and that the laws of India apply.",
      material: true,
      emailedOn: null,
      noEmailBecause: FIRST_PUBLICATION,
    },
  ],
  privacy: [
    {
      version: "1.0",
      date: FIRST_PUBLISHED,
      summary:
        "First published. Lists every kind of information we hold, why we hold it and on what basis; names every outside company that touches it and the country it works in; sets out how long each thing is kept; and explains every right you have and how to use it without asking us.",
      material: true,
      emailedOn: null,
      noEmailBecause: FIRST_PUBLICATION,
    },
  ],
  cookies: [
    {
      version: "1.0",
      date: FIRST_PUBLISHED,
      summary:
        "First published. Names every single thing kept on your device, what it is for and how long it lasts; explains that the question is asked differently depending on where you are; and states that there are no advertising or screen-recording services on the site at all.",
      material: true,
      emailedOn: null,
      noEmailBecause: FIRST_PUBLICATION,
    },
  ],
  "community-rules": [
    {
      version: "1.0",
      date: FIRST_PUBLISHED,
      summary:
        "First published. The rules for all three modes: no fee may ever be asked of a seeker or a candidate, no work abroad may be advertised without the licence the law requires, no listing may exclude people in wording the law does not allow, no computer-made picture may be passed off as a photograph, and contact details stay out of listings. Also sets out the known scam patterns and what happens when a rule is broken.",
      material: true,
      emailedOn: null,
      noEmailBecause: FIRST_PUBLICATION,
    },
  ],
  refunds: [
    {
      version: "1.0",
      date: FIRST_PUBLISHED,
      summary:
        "First published. A subscription can be cancelled at any time and runs to the end of the period already paid for; a Spotlight slot that never displayed is refunded without being asked for; a complaint is acknowledged within 48 hours and resolved within 30 days.",
      material: true,
      emailedOn: null,
      noEmailBecause: FIRST_PUBLICATION,
    },
  ],
  accessibility: [
    {
      version: "1.0",
      date: FIRST_PUBLISHED,
      summary:
        "First published. States the standard the site is built to, what is checked automatically on every single change, the places we already know fall short, and how to tell us about a problem.",
      material: false,
      emailedOn: null,
      noEmailBecause:
        "A statement about how the site is built. It changes nothing anybody agreed to.",
    },
  ],
};

/** The version now published — the first entry, because the list is newest first. */
export function currentVersion(slug: LegalDocSlug): LegalVersion {
  const history = LEGAL_VERSIONS[slug];
  const latest = history[0];
  if (!latest) {
    throw new Error(
      `The document "${slug}" has no version history. Every legal document must have at least one entry in src/content/legal/versions.ts.`,
    );
  }
  return latest;
}

/** One material change that still owes everyone with an account an email. */
export type PendingLegalNotice = {
  readonly slug: LegalDocSlug;
  readonly version: LegalVersion;
};

/**
 * The queue the "we have changed a legal document" email is sent from.
 *
 * A material change with no email date and no written reason for not sending
 * one is in this list until the email really goes out. Nothing sends it from
 * here — this is the list, and the scheduled job that reads it is the sender —
 * but nothing can fall off the end either, because the unit tests read the
 * same list and a version with neither a date nor a reason fails them.
 */
export function materialChangesAwaitingEmail(): readonly PendingLegalNotice[] {
  const pending: PendingLegalNotice[] = [];
  for (const slug of LEGAL_DOC_SLUGS) {
    for (const version of LEGAL_VERSIONS[slug]) {
      if (!version.material) continue;
      if (version.emailedOn !== null) continue;
      if (version.noEmailBecause !== null) continue;
      pending.push({ slug, version });
    }
  }
  return pending;
}

/** How a version's email state reads on the page. */
export type NoticeState =
  | { readonly kind: "sent"; readonly on: IsoDate }
  | { readonly kind: "due" }
  | { readonly kind: "not-owed"; readonly because: string }
  | { readonly kind: "minor" };

/** What the page says about a version's email, in one place so it cannot vary. */
export function noticeState(version: LegalVersion): NoticeState {
  if (!version.material) return { kind: "minor" };
  if (version.emailedOn !== null) return { kind: "sent", on: version.emailedOn };
  if (version.noEmailBecause !== null) {
    return { kind: "not-owed", because: version.noEmailBecause };
  }
  return { kind: "due" };
}
