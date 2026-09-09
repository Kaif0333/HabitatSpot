import type { ReportCategory, ReportTarget } from "@/server/db/types";

/**
 * The reasons somebody may give for reporting something.
 *
 * Plain English: a reason is always **picked from this list and never typed**
 * (product specification §3.10). Two reasons for that, and both matter:
 *
 *  · a typed reason is free text, and free text cannot be counted, compared or
 *    acted on automatically — so it would sit in a queue waiting for a person;
 *  · a fixed list is what lets the database refuse anything else outright. The
 *    `report.category` column has this exact list written into it, so a made-up
 *    reason cannot be stored even if somebody sends one straight to the server.
 *
 * The words below are the words a worried person reads at the worst moment of
 * their day. They are short, they are specific, and none of them is a category
 * name dressed up — "They asked me for money", not "Financial solicitation".
 */

/** What a person says they are reporting, in their own terms. */
export const REPORT_SUBJECTS = ["place", "job", "message", "person"] as const;

export type ReportSubject = (typeof REPORT_SUBJECTS)[number];

/** True when this is one of the four things a person may report. */
export function isReportSubject(value: unknown): value is ReportSubject {
  return typeof value === "string" && (REPORT_SUBJECTS as readonly string[]).includes(value);
}

/** One reason, as it appears on the form. */
export type ReportReason = {
  /** The value the database stores. */
  readonly category: ReportCategory;
  /** The words on the radio button. */
  readonly label: string;
  /** One line under it, so nobody has to guess which reason is theirs. */
  readonly help: string;
};

/** One of the four things a person may report, with its own list of reasons. */
export type ReportSubjectSpec = {
  readonly subject: ReportSubject;
  /** The words on the choice. */
  readonly label: string;
  /** One line under it. */
  readonly help: string;
  /**
   * What the database calls it. A job advert and a room are both rows in the
   * listing table — one table, three shapes — so both are `listing` here.
   */
  readonly targetType: ReportTarget;
  /** What we call the thing on screen once it has been chosen. */
  readonly itemNoun: string;
  readonly reasons: readonly ReportReason[];
};

/* Reasons reused across more than one subject, written once. */

const ASKED_FOR_MONEY: ReportReason = {
  category: "asked_me_for_money",
  label: "They asked me for money",
  help: "A deposit, a token amount, a registration fee — anything, before anything has happened.",
};

const ABUSIVE: ReportReason = {
  category: "abusive_or_threatening",
  label: "Abusive or threatening",
  help: "Insults, harassment, or a threat of any kind.",
};

const UNDER_18: ReportReason = {
  category: "appears_under_18",
  label: "This user appears to be under 18",
  help: "We act on this before we weigh anything else, and the account is held straight away.",
};

const ILLEGAL: ReportReason = {
  category: "illegal_content",
  label: "Illegal content",
  help: "Anything unlawful, including images of a child and any threat to a person.",
};

const IMPERSONATION: ReportReason = {
  category: "not_the_real_owner",
  label: "They are pretending to be somebody else",
  help: "The person, the company or the photograph belongs to somebody who is not them.",
};

/** The four subjects, each with the reasons that make sense for it. */
export const REPORT_SUBJECT_SPECS: readonly ReportSubjectSpec[] = [
  {
    subject: "place",
    label: "A place to stay, or a property for sale",
    help: "A room, a flat, a house, a plot — anything listed under Stay or Buy.",
    targetType: "listing",
    itemNoun: "listing",
    reasons: [
      {
        category: "not_the_real_owner",
        label: "They are not the owner",
        help: "The person advertising does not own the place or run it.",
      },
      {
        category: "already_rented_or_sold",
        label: "It is already rented or sold",
        help: "The place has gone and the advert is still up.",
      },
      {
        category: "wrong_price",
        label: "The price is not the price",
        help: "The rent or the asking price changes the moment you ask about it.",
      },
      {
        category: "photos_not_of_this_place",
        label: "The photos are not of this place",
        help: "The pictures were taken somewhere else, or belong to another advert.",
      },
      {
        category: "duplicate",
        label: "The same place, posted more than once",
        help: "The identical advert appears again under another heading.",
      },
      ASKED_FOR_MONEY,
      ABUSIVE,
      {
        category: "discriminatory_wording",
        label: "Wording that shuts people out",
        help: "It rules people out by religion, caste, race or where they come from.",
      },
      UNDER_18,
      ILLEGAL,
    ],
  },
  {
    subject: "job",
    label: "A job advert",
    help: "Anything listed under Jobs, and anything an employer sent you about one.",
    targetType: "listing",
    itemNoun: "job advert",
    reasons: [
      {
        category: "asked_me_for_money",
        label: "They asked me for money",
        help: "A registration fee, a training fee, a deposit. No employer may charge a candidate anything.",
      },
      {
        category: "not_the_real_owner",
        label: "This is not a real employer",
        help: "The company does not exist, or somebody is using its name without permission.",
      },
      {
        category: "already_rented_or_sold",
        label: "The job is already filled",
        help: "The role has gone and the advert is still up.",
      },
      {
        category: "wrong_price",
        label: "The pay is not what was advertised",
        help: "The money offered is different from the range on the advert.",
      },
      {
        category: "duplicate",
        label: "The same job, posted more than once",
        help: "The identical advert appears again under another heading.",
      },
      ABUSIVE,
      {
        category: "discriminatory_wording",
        label: "Wording that shuts people out",
        help: "It rules candidates out by religion, caste, race, region or marital status.",
      },
      UNDER_18,
      ILLEGAL,
    ],
  },
  {
    subject: "message",
    label: "A message somebody sent me",
    help: "One message in a conversation on this site.",
    targetType: "message",
    itemNoun: "message",
    reasons: [ASKED_FOR_MONEY, ABUSIVE, IMPERSONATION,
      {
        category: "discriminatory_wording",
        label: "Wording that shuts people out",
        help: "It rules people out by religion, caste, race or where they come from.",
      },
      UNDER_18,
      ILLEGAL,
    ],
  },
  {
    subject: "person",
    label: "A person's account",
    help: "The person behind the adverts or the messages, rather than one advert.",
    targetType: "account",
    itemNoun: "account",
    reasons: [
      IMPERSONATION,
      ASKED_FOR_MONEY,
      ABUSIVE,
      {
        category: "discriminatory_wording",
        label: "Wording that shuts people out",
        help: "They rule people out by religion, caste, race or where they come from.",
      },
      UNDER_18,
      ILLEGAL,
    ],
  },
];

/** The one subject, by name. */
export function reportSubjectSpec(subject: ReportSubject): ReportSubjectSpec {
  const found = REPORT_SUBJECT_SPECS.find((spec) => spec.subject === subject);
  // The list above covers every value the type allows, so this cannot happen at
  // run time. The throw is here so a future subject added to the type without a
  // matching entry fails loudly rather than rendering an empty form.
  if (!found) throw new Error(`No report reasons are written for "${subject}".`);
  return found;
}

/** Is this reason offered for this subject? Checked on the server, every time. */
export function isReasonAllowedFor(subject: ReportSubject, category: string): category is ReportCategory {
  return reportSubjectSpec(subject).reasons.some((reason) => reason.category === category);
}

/** The words for one reason, for an email or the tracker page. */
export function reportReasonLabel(category: ReportCategory): string {
  for (const spec of REPORT_SUBJECT_SPECS) {
    const found = spec.reasons.find((reason) => reason.category === category);
    if (found) return found.label;
  }
  return "Reported";
}
