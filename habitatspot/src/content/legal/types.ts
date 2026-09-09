/**
 * The shape of a published legal document.
 *
 * Plain English, because a founder may well read this file: the six documents
 * on HabitatSpot are written as *data*, not as pages. Each one is a list of
 * numbered sections, and each section is a list of small blocks — a paragraph,
 * a list, a two-column table, a set of records, a boxed statement, or a slot
 * that prints something generated elsewhere in the code.
 *
 * Two things fall out of that, and both of them matter:
 *
 *  1. There is exactly one page file for all six documents, so terms and
 *     refunds can never quietly end up looking like two different websites.
 *  2. A test can read the documents the same way the page does, and fail the
 *     build when a required item goes missing.
 */

/** A date written the way a computer sorts it: 2026-09-08. */
export type IsoDate = string;

/** The six documents, by the last piece of their web address. */
export type LegalDocSlug =
  | "terms"
  | "privacy"
  | "cookies"
  | "community-rules"
  | "refunds"
  | "accessibility";

/** Every slug, in the order the documents are listed to a reader. */
export const LEGAL_DOC_SLUGS = [
  "terms",
  "privacy",
  "community-rules",
  "cookies",
  "refunds",
  "accessibility",
] as const satisfies readonly LegalDocSlug[];

/** True when a piece of a web address is one of the six documents. */
export function isLegalDocSlug(value: unknown): value is LegalDocSlug {
  return (
    typeof value === "string" &&
    (LEGAL_DOC_SLUGS as readonly string[]).includes(value)
  );
}

/**
 * The pieces of a document that are not written by hand.
 *
 * A slot is how a document says "print the real list here". The processors
 * table comes from the service register, the storage list comes from the
 * consent feature, and the company details come from the one file the founder
 * fills in. None of the three can be typed into a document by hand, which is
 * the whole point: a hand-typed copy drifts, and a legal page that has drifted
 * is a legal page that is wrong.
 */
export type LegalSlot =
  /** The processors table, generated from `src/server/services/registry.ts`. */
  | "processors"
  /** Everything kept on a device, generated from the consent feature. */
  | "storage-keys"
  /** Legal name, registration number, tax number, registered address. */
  | "company-details"
  /** The named Grievance Officer, their backup, and how to reach the desk. */
  | "grievance-contact";

/** One record in a `records` block: a title, then a value per named field. */
export type LegalRecord = {
  /** What the record is about — the row heading, in effect. */
  readonly title: string;
  /** One value per field, in the same order the fields are listed. */
  readonly values: readonly string[];
};

/** One piece of a section. */
export type LegalBlock =
  /** An ordinary paragraph. */
  | { readonly kind: "paragraph"; readonly text: string }
  /** A bulleted list, or a numbered one when `ordered` is true. */
  | {
      readonly kind: "list";
      readonly ordered?: boolean;
      readonly items: readonly string[];
    }
  /**
   * A statement set apart from the prose — the sentences from the product
   * rules that are reused word for word, and the promises worth pausing on.
   */
  | { readonly kind: "callout"; readonly label: string; readonly text: string }
  /**
   * A two-column table: a thing, and one fact about it. Two columns fit on a
   * phone, so this really is drawn as a table.
   */
  | {
      readonly kind: "pairs";
      readonly termLabel: string;
      readonly valueLabel: string;
      readonly rows: readonly (readonly [string, string])[];
    }
  /**
   * Three or more columns. Drawn as a list of records rather than a wide
   * table, because a table that has to be dragged sideways on a phone is a
   * table nobody reads — and a legal page nobody can read is not a legal page.
   */
  | {
      readonly kind: "records";
      readonly fields: readonly string[];
      readonly rows: readonly LegalRecord[];
    }
  /** Print something generated elsewhere. See `LegalSlot`. */
  | { readonly kind: "slot"; readonly slot: LegalSlot };

/** One numbered section of a document. */
export type LegalSection = {
  /** The piece after the "#" in the address, so a section can be linked to. */
  readonly id: string;
  /** The heading, written as a sentence rather than a legal label. */
  readonly heading: string;
  readonly blocks: readonly LegalBlock[];
};

/**
 * One published version of a document.
 *
 * `material` is the flag that starts the email. A material change is one that
 * changes what somebody agreed to or what we do with their information — not a
 * typo, not a clearer sentence. Every material version must say either when
 * everyone with an account was emailed, or why no email was owed.
 */
export type LegalVersion = {
  /** "1.0", "1.1", "2.0". A whole number means the document was rewritten. */
  readonly version: string;
  /** The day this version went live. */
  readonly date: IsoDate;
  /** What changed, in one or two sentences a non-lawyer can act on. */
  readonly summary: string;
  /** Does this change what somebody agreed to? Then everyone is told. */
  readonly material: boolean;
  /** The day the email went out, or null if it has not gone yet. */
  readonly emailedOn: IsoDate | null;
  /** Why no email was owed. Only ever set when `emailedOn` is null. */
  readonly noEmailBecause: string | null;
};

/** One of the six documents, whole. */
export type LegalDocument = {
  readonly slug: LegalDocSlug;
  /** What the document is called on screen and in the browser tab. */
  readonly name: string;
  /** One sentence for search results and share cards. */
  readonly metaDescription: string;
  /** The sentence under the heading. Says what the document is for. */
  readonly lead: string;
  /** Who most needs to read it. Shown as a small line beside the date. */
  readonly who: string;
  readonly sections: readonly LegalSection[];
  /** Newest first. The first entry is the version now published. */
  readonly versions: readonly LegalVersion[];
};
