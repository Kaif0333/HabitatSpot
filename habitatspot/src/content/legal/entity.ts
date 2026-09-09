/**
 * The company behind HabitatSpot — the facts only the founder can supply.
 *
 * Plain English, because this file is written for the founder to fill in:
 *
 *  · Every field below is a real-world fact about the business. Nobody on the
 *    build can invent one of them, and inventing one would be worse than
 *    leaving it out: a wrong company number or a wrong address on a legal page
 *    is a legal problem, not a typo.
 *  · So each unknown fact is `null`. Nothing on the site ever shows a stand-in,
 *    a dash, or the words "to be confirmed". A page either leaves the sentence
 *    out entirely, or — where the law expects the line to be there, as on the
 *    refunds page — prints one honest sentence saying why it is not filled in
 *    yet. That sentence is the `whileMissing` line on the fact below, written
 *    once so two pages cannot say it differently.
 *  · When the founder supplies a fact, one line changes here and every page
 *    that needs it — the footer, About, Refunds, the Grievance page — picks it
 *    up at once. There is no second copy anywhere.
 *
 * Where each fact is needed:
 *  · `registeredName`      footer operator line · /about · /legal/refunds
 *  · `registrationNumber`  /about · /legal/refunds
 *  · `registeredAddress`   /about · /legal/refunds · /trust/grievance
 *  · `gstNumber`           invoices · /legal/refunds
 *  · `supportEmail`        /about · /contact · /legal/refunds
 *  · `grievanceOfficer`    /trust/grievance (a named person is required)
 *  · `grievanceBackup`     the three-hour takedown lane
 *  · `entityType`, `jurisdictionCity`, `privacyEmail`  /legal/terms · /legal/privacy
 *
 * `ENTITY_FACTS`, near the bottom, is the same information again as a labelled
 * list: for each fact, what to call it on screen, exactly what the founder has
 * to supply, what a reader is told while it is missing, and what is incomplete
 * without it. The legal pages print from that list, so the labels and the
 * wording live here too rather than being retyped into a page.
 */

/** A postal address, one line per line, in the order it is written on an envelope. */
export type PostalAddress = readonly string[];

export type GrievanceOfficer = {
  /** The person's name. Required by law to be published; we have one. */
  readonly name: string;
  /** The job title printed under the name. */
  readonly role: string;
  /** Their published address for complaints. Null until the domain exists. */
  readonly email: string | null;
  /** Their published postal address. Null until the company has one. */
  readonly postalAddress: PostalAddress | null;
};

export type LegalEntity = {
  /** The name the public knows the site by. */
  readonly tradingName: string;
  /** The one address the site answers on, with no scheme and no trailing slash. */
  readonly websiteAddress: string;
  /** The registered name of the company that operates HabitatSpot. */
  readonly registeredName: string | null;
  /** Sole proprietorship, partnership, LLP or private limited company. */
  readonly entityType: string | null;
  /** The company or firm registration number, exactly as issued. */
  readonly registrationNumber: string | null;
  /** The registered office address. */
  readonly registeredAddress: PostalAddress | null;
  /** The goods and services tax registration number, for invoices. */
  readonly gstNumber: string | null;
  /** The address a visitor may write to for ordinary support. */
  readonly supportEmail: string | null;
  /** The address for questions about personal information and rights requests. */
  readonly privacyEmail: string | null;
  /** The country whose law governs the terms of use. */
  readonly governingLaw: string;
  /** The city whose courts hear a dispute. Normally the registered office's city. */
  readonly jurisdictionCity: string | null;
  /** The named officer who answers complaints, and how to reach them. */
  readonly grievanceOfficer: GrievanceOfficer;
  /** The second named person for the three-hour legal-order lane. */
  readonly grievanceBackup: string | null;
  /** The backup person's job title, printed under their name. */
  readonly grievanceBackupRole: string | null;
};

/**
 * The facts as they stand on 8 September 2026.
 *
 * Known: the Grievance Officer is the founder himself (founder answer 4), the
 * law that applies is India's, and the site currently answers on its temporary
 * hosting address. Everything else waits on the company being registered and
 * the domain being bought (founder answer 9), so it is honestly `null` here.
 */
export const LEGAL_ENTITY: LegalEntity = {
  tradingName: "HabitatSpot",
  websiteAddress: "habitatspot.vercel.app",
  registeredName: null,
  entityType: null,
  registrationNumber: null,
  registeredAddress: null,
  gstNumber: null,
  supportEmail: null,
  privacyEmail: null,
  governingLaw: "the laws of India",
  jurisdictionCity: null,
  grievanceOfficer: {
    name: "Kaif",
    role: "Founder, and the officer named for grievances",
    email: null,
    postalAddress: null,
  },
  grievanceBackup: null,
  grievanceBackupRole: null,
};

/**
 * The one line the footer prints about who runs the site — or nothing at all,
 * while the registered name is still missing. A caller writes:
 *
 *   const operator = operatorLine();
 *   {operator ? <p>{operator}</p> : null}
 */
export function operatorLine(entity: LegalEntity = LEGAL_ENTITY): string | null {
  if (!entity.registeredName) return null;
  return entity.registrationNumber
    ? `HabitatSpot is operated by ${entity.registeredName}, registered as ${entity.registrationNumber}.`
    : `HabitatSpot is operated by ${entity.registeredName}.`;
}

/* ---------------------------------------------------------------------------
   The same facts, labelled — this is what the legal pages print from
   ------------------------------------------------------------------------ */

/** The facts, by name. */
export type EntityFactId =
  | "tradingName"
  | "websiteAddress"
  | "legalName"
  | "entityType"
  | "registrationNumber"
  | "gstNumber"
  | "registeredAddress"
  | "governingLaw"
  | "jurisdictionCity"
  | "supportEmail"
  | "privacyEmail"
  | "grievanceOfficerName"
  | "grievanceOfficerRole"
  | "grievanceOfficerEmail"
  | "grievancePostalAddress"
  | "grievanceBackupName"
  | "grievanceBackupRole";

/** One fact, with everything a reader and the founder both need. */
export type EntityFact = {
  readonly id: EntityFactId;
  /** What it is called on screen. */
  readonly label: string;
  /** The fact itself, or null while the founder has not supplied it. */
  readonly value: string | null;
  /** For the founder: exactly what to put here, and where to find it. */
  readonly whatToSupply: string;
  /** For the reader: the honest sentence printed while the value is null. */
  readonly whileMissing: string;
  /** What is incomplete until this arrives. Written for the founder. */
  readonly neededBy: string;
};

/** A postal address as one readable line. Null stays null. */
function oneLine(address: PostalAddress | null): string | null {
  return address === null ? null : address.join(", ");
}

/**
 * Every fact, in the order a reader meets them.
 *
 * The values are read from `LEGAL_ENTITY` above and never retyped, so this
 * list cannot fall out of step with the one the footer and the grievance desk
 * use. What is written out here is the labelling: the name on screen, the
 * founder's instruction, and the sentence a reader sees in the meantime.
 */
export const ENTITY_FACTS: readonly EntityFact[] = [
  {
    id: "tradingName",
    label: "Trading name",
    value: LEGAL_ENTITY.tradingName,
    whatToSupply:
      "The name the public knows the site by. Change it only if the product itself is renamed.",
    whileMissing: "",
    neededBy: "Supplied.",
  },
  {
    id: "websiteAddress",
    label: "Website",
    value: LEGAL_ENTITY.websiteAddress,
    whatToSupply:
      "The one address the site answers on, with no https:// and no trailing slash. Replace it with habitatspot.com the day the domain is bought, and set NEXT_PUBLIC_SITE_URL to match.",
    whileMissing: "",
    neededBy: "Supplied, but temporary: the real domain is not bought yet.",
  },
  {
    id: "legalName",
    label: "Registered name of the business",
    value: LEGAL_ENTITY.registeredName,
    whatToSupply:
      "The name exactly as it appears on the incorporation or registration certificate, including the suffix — for example 'HabitatSpot Technologies Private Limited'. If you trade as an individual, put your own full legal name and set the kind of business to 'Sole proprietorship'.",
    whileMissing:
      "Not registered yet. HabitatSpot is run by its founder while the business is being set up, and this line is filled in — with the change dated in the history below — on the day the registration is issued.",
    neededBy:
      "The refunds page, the terms, every tax invoice, and the payment company's own checks before money can be taken.",
  },
  {
    id: "entityType",
    label: "Kind of business",
    value: LEGAL_ENTITY.entityType,
    whatToSupply:
      "One of: Sole proprietorship · Partnership · Limited Liability Partnership · Private Limited Company. It decides which registration number is printed beside it.",
    whileMissing: "Published together with the registered name.",
    neededBy: "The refunds page and the tax invoices.",
  },
  {
    id: "registrationNumber",
    label: "Registration number",
    value: LEGAL_ENTITY.registrationNumber,
    whatToSupply:
      "The company identification number (CIN) for a company, the LLP identification number for an LLP, or the shop-and-establishment or Udyam registration number for a proprietorship.",
    whileMissing: "Published together with the registered name.",
    neededBy:
      "The refunds page — the payment company requires a registration number on a published policy.",
  },
  {
    id: "gstNumber",
    label: "GST number",
    value: LEGAL_ENTITY.gstNumber,
    whatToSupply:
      "The fifteen-character GSTIN issued after GST registration. Registration is required once turnover crosses the threshold, and the payment company asks for it before it will issue tax invoices.",
    whileMissing:
      "Not registered for GST yet. Prices are shown with any tax already included, and a tax invoice carrying this number is issued from the day the registration exists.",
    neededBy: "Every invoice, the pricing page's tax line, and the refunds page.",
  },
  {
    id: "registeredAddress",
    label: "Registered address",
    value: oneLine(LEGAL_ENTITY.registeredAddress),
    whatToSupply:
      "The full postal address on the registration certificate, ending in the PIN code, written one line per line. This address is published — do not use a home address you are not willing to print.",
    whileMissing:
      "Published together with the registered name. Until then, write through the grievance desk on this site and a person answers within one working day.",
    neededBy:
      "The refunds page, the privacy notice, the grievance desk, and every legal notice sent to us.",
  },
  {
    id: "governingLaw",
    label: "Law that applies",
    value: LEGAL_ENTITY.governingLaw,
    whatToSupply:
      "The country whose law governs the terms. India, decided with the rest of the product rules.",
    whileMissing: "",
    neededBy: "Supplied.",
  },
  {
    id: "jurisdictionCity",
    label: "Courts",
    value: LEGAL_ENTITY.jurisdictionCity,
    whatToSupply:
      "The city whose courts hear a dispute — normally the city of the registered address. Expected to be Hyderabad, Telangana, but it follows wherever the business is actually registered.",
    whileMissing:
      "Named with the registered address. Until then a dispute is heard by the courts of the place in India where the business is registered.",
    neededBy: "The terms of use.",
  },
  {
    id: "supportEmail",
    label: "Support email",
    value: LEGAL_ENTITY.supportEmail,
    whatToSupply:
      "The address people write to for ordinary help — for example help@habitatspot.com. It has to be on the site's own domain, so it waits for the domain to be bought and its email records to be set up.",
    whileMissing:
      "The contact form on this site is the way to reach us, and it opens a numbered ticket you can follow. A published email address arrives with the domain.",
    neededBy: "The refunds page, the contact page, and every email we send.",
  },
  {
    id: "privacyEmail",
    label: "Privacy email",
    value: LEGAL_ENTITY.privacyEmail,
    whatToSupply:
      "The address for questions about personal information and for rights requests — for example privacy@habitatspot.com. It may be the same mailbox as support, but publish it separately.",
    whileMissing:
      "Use the privacy centre in your account settings, which handles a request in minutes, or the grievance desk if you would rather write to a person.",
    neededBy: "The privacy notice.",
  },
  {
    id: "grievanceOfficerName",
    label: "Grievance Officer",
    value: LEGAL_ENTITY.grievanceOfficer.name,
    whatToSupply:
      "The full legal name of the named officer, as it should be printed. Answered on 8 September 2026: the founder. Replace the short form with the full name once the business is registered.",
    whileMissing: "",
    neededBy: "Supplied, in short form.",
  },
  {
    id: "grievanceOfficerRole",
    label: "Their role",
    value: LEGAL_ENTITY.grievanceOfficer.role,
    whatToSupply:
      "The job title printed under the name. Keep it accurate — a named officer with an invented title is worse than no title.",
    whileMissing: "",
    neededBy: "Supplied.",
  },
  {
    id: "grievanceOfficerEmail",
    label: "Grievance email",
    value: LEGAL_ENTITY.grievanceOfficer.email,
    whatToSupply:
      "The address a grievance may be sent to directly — for example grievance@habitatspot.com. It must be on the site's own domain and it must be read every working day.",
    whileMissing:
      "The grievance desk on this site is the route, and it gives you a ticket number the moment you send it. A published email address arrives with the domain.",
    neededBy:
      "The privacy notice and the grievance desk. Indian law expects a published name and a published contact for the officer.",
  },
  {
    id: "grievancePostalAddress",
    label: "Grievance postal address",
    value: oneLine(LEGAL_ENTITY.grievanceOfficer.postalAddress),
    whatToSupply:
      "The postal address a written grievance may be sent to. Normally the registered address; write it out here anyway, so changing one does not silently change the other.",
    whileMissing: "Published together with the registered address.",
    neededBy: "The privacy notice and the grievance desk.",
  },
  {
    id: "grievanceBackupName",
    label: "Backup officer",
    value: LEGAL_ENTITY.grievanceBackup,
    whatToSupply:
      "A second named person who can act when the officer cannot. They hold the signed one-tap link that meets the three-hour clock for a lawful order, so they must be reachable at night.",
    whileMissing:
      "Not named yet. Until a second person is named, the officer above holds the out-of-hours link alone.",
    neededBy:
      "The three-hour lawful-order lane. One name only is a single point of failure on a legal clock.",
  },
  {
    id: "grievanceBackupRole",
    label: "Their role",
    value: LEGAL_ENTITY.grievanceBackupRole,
    whatToSupply: "The backup officer's job title, printed under their name.",
    whileMissing: "Published together with the backup officer's name.",
    neededBy: "The grievance desk.",
  },
];

/** Look one fact up. Throws rather than returning nothing, so a typo is loud. */
export function entityFact(id: EntityFactId): EntityFact {
  const fact = ENTITY_FACTS.find((one) => one.id === id);
  if (!fact) {
    throw new Error(
      `No company fact called "${id}". The list is in src/content/legal/entity.ts, and it is the only place these facts are written.`,
    );
  }
  return fact;
}

/**
 * The value, or a short stand-in phrase for use inside a running sentence.
 *
 * This is not a "to be confirmed" dash: the caller supplies a phrase that
 * makes the sentence true while the fact is missing — "the city in India where
 * the business is registered", say. Where a page needs the labelled line
 * instead, it prints the fact's own `whileMissing` sentence.
 */
export function entityValueOr(id: EntityFactId, standIn: string): string {
  return entityFact(id).value ?? standIn;
}

/** Every fact the founder still has to supply. Also read by the unit tests. */
export const MISSING_ENTITY_FACTS: readonly EntityFact[] = ENTITY_FACTS.filter(
  (fact) => fact.value === null,
);

/**
 * The facts shown as "who you are dealing with" — on the refunds page, which
 * the payment company reads, and in the terms of use.
 */
export const COMPANY_DETAIL_FACT_IDS = [
  "tradingName",
  "legalName",
  "entityType",
  "registrationNumber",
  "gstNumber",
  "registeredAddress",
  "supportEmail",
  "websiteAddress",
] as const satisfies readonly EntityFactId[];

/** The facts shown as the grievance contact, on the privacy notice. */
export const GRIEVANCE_FACT_IDS = [
  "grievanceOfficerName",
  "grievanceOfficerRole",
  "grievanceOfficerEmail",
  "grievancePostalAddress",
  "grievanceBackupName",
  "grievanceBackupRole",
] as const satisfies readonly EntityFactId[];
