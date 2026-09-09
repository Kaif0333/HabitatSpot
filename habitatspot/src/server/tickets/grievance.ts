import { LEGAL_ENTITY } from "@/content/legal/entity";

/**
 * The grievance desk: who answers, and what a complaint may be about.
 *
 * Plain English: Indian law wants a named human being, a role, a published
 * address and a stated clock — not a form that disappears into an inbox. The
 * name comes from `src/content/legal/entity.ts`, which is where every fact only
 * the founder can supply lives. The role is written here because it is not a
 * fact anybody has to look up: the founder answers complaints himself until the
 * company is large enough to have somebody else do it.
 */

/** The officer, ready to print. */
export const OFFICER = {
  name: LEGAL_ENTITY.grievanceOfficer.name,
  /** The title printed under the name. */
  role: "Founder and Grievance Officer",
  /** Their published email, or `null` while the domain is not bought yet. */
  email: LEGAL_ENTITY.grievanceOfficer.email,
  /**
   * The published postal address: the officer's own if one is given, otherwise
   * the company's registered office. `null` while neither exists.
   */
  postalAddress:
    LEGAL_ENTITY.grievanceOfficer.postalAddress ?? LEGAL_ENTITY.registeredAddress,
  /** The second named person for the three-hour lawful-order lane. */
  backup: LEGAL_ENTITY.grievanceBackup,
} as const;

/**
 * What a complaint is about. Picked, never typed — the same rule as a report,
 * for the same reason: a category can be counted and routed, free text cannot.
 *
 * The slugs are what the `ticket.category` column stores, and they are short
 * because that column allows sixty characters.
 */
export const GRIEVANCE_CATEGORIES = [
  {
    value: "report_not_acted_on",
    label: "I reported something and nothing happened",
    help: "You have a ticket number and the clock on it has run out.",
  },
  {
    value: "content_hidden_wrongly",
    label: "My listing, job or account was held or hidden",
    help: "You think the rule that fired was applied to the wrong thing.",
  },
  {
    value: "personal_information",
    label: "Something about my personal information",
    help: "A copy of what we hold, a correction, an erasure, or withdrawing a permission.",
  },
  {
    value: "contact_details_shown",
    label: "My phone number or email appeared somewhere it should not",
    help: "Anywhere on the site, in a message, or in a search engine.",
  },
  {
    value: "payment_or_refund",
    label: "A payment or a refund for Premium or Spotlight",
    help: "The only money on this site is what you pay us. Money never moves between users.",
  },
  {
    value: "how_we_behaved",
    label: "How HabitatSpot itself behaved",
    help: "A decision we made, something we said, or something we failed to do.",
  },
  {
    value: "other",
    label: "Something else",
    help: "Tell us in your own words below.",
  },
] as const;

export type GrievanceCategory = (typeof GRIEVANCE_CATEGORIES)[number]["value"];

/** True when this is one of the categories the form offers. */
export function isGrievanceCategory(value: unknown): value is GrievanceCategory {
  return (
    typeof value === "string" &&
    GRIEVANCE_CATEGORIES.some((category) => category.value === value)
  );
}

/** The words for one category, for the tracker page and the email. */
export function grievanceCategoryLabel(value: string): string {
  return (
    GRIEVANCE_CATEGORIES.find((category) => category.value === value)?.label ??
    "A complaint"
  );
}
