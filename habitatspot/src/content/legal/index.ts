/**
 * The six published legal documents — the one door into this folder.
 *
 * Plain English: the terms, the privacy notice, the cookies page, the
 * community rules, the refunds policy and the accessibility statement are all
 * written as data in this folder, and one page draws all six. Everything a
 * page, a test or a scheduled job needs is exported from here.
 *
 * Nothing in this folder touches the network, the database or a cookie. That
 * is what lets the unit tests read exactly what a visitor reads.
 */

import { ACCESSIBILITY_DOCUMENT } from "./accessibility";
import { COMMUNITY_RULES_DOCUMENT } from "./community-rules";
import { COOKIES_DOCUMENT } from "./cookies";
import { PRIVACY_DOCUMENT } from "./privacy";
import { REFUNDS_DOCUMENT } from "./refunds";
import { TERMS_DOCUMENT } from "./terms";
import type { LegalDocSlug, LegalDocument } from "./types";
import { LEGAL_DOC_SLUGS } from "./types";

/** Every document, keyed by the last piece of its web address. */
const DOCUMENTS: Record<LegalDocSlug, LegalDocument> = {
  terms: TERMS_DOCUMENT,
  privacy: PRIVACY_DOCUMENT,
  cookies: COOKIES_DOCUMENT,
  "community-rules": COMMUNITY_RULES_DOCUMENT,
  refunds: REFUNDS_DOCUMENT,
  accessibility: ACCESSIBILITY_DOCUMENT,
};

/**
 * All six, in the order the site plan lists them: the agreement, then what we
 * do with your information, then how to behave here, then what is kept on your
 * device, then money, and last how the site itself is built.
 */
export const LEGAL_DOCUMENTS: readonly LegalDocument[] = LEGAL_DOC_SLUGS.map(
  (slug) => DOCUMENTS[slug],
);

/** One document. Throws rather than returning nothing, so a typo is loud. */
export function legalDocument(slug: LegalDocSlug): LegalDocument {
  return DOCUMENTS[slug];
}

export {
  ENTITY_FACTS,
  COMPANY_DETAIL_FACT_IDS,
  GRIEVANCE_FACT_IDS,
  LEGAL_ENTITY,
  MISSING_ENTITY_FACTS,
  entityFact,
  entityValueOr,
  operatorLine,
  type EntityFact,
  type EntityFactId,
  type LegalEntity,
} from "./entity";

export {
  PROCESSOR_COLUMNS,
  PROCESSOR_ROWS,
  PROCESSORS_INTRODUCTION,
  OUTSIDE_PROCESSOR_COUNT,
  type ProcessorRow,
} from "./processors";

export {
  COMMUNITY_RULES_REMINDER,
  YEARLY_REMINDERS,
  nextReminderDue,
  type YearlyReminder,
} from "./reminders";

export {
  FIRST_PUBLISHED,
  LEGAL_VERSIONS,
  currentVersion,
  materialChangesAwaitingEmail,
  noticeState,
  type NoticeState,
  type PendingLegalNotice,
} from "./versions";

export {
  LEGAL_DOC_SLUGS,
  isLegalDocSlug,
  type IsoDate,
  type LegalBlock,
  type LegalDocSlug,
  type LegalDocument,
  type LegalRecord,
  type LegalSection,
  type LegalSlot,
  type LegalVersion,
} from "./types";
