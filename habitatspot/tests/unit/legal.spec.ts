import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { afterEach, beforeEach, describe, expect, it } from "vitest";

import {
  COMMUNITY_RULES_REMINDER,
  COMPANY_DETAIL_FACT_IDS,
  ENTITY_FACTS,
  GRIEVANCE_FACT_IDS,
  LEGAL_DOCUMENTS,
  LEGAL_DOC_SLUGS,
  LEGAL_ENTITY,
  LEGAL_VERSIONS,
  MISSING_ENTITY_FACTS,
  PROCESSOR_ROWS,
  YEARLY_REMINDERS,
  currentVersion,
  entityFact,
  isLegalDocSlug,
  legalDocument,
  materialChangesAwaitingEmail,
  nextReminderDue,
  noticeState,
  type LegalBlock,
  type LegalDocSlug,
  type LegalDocument,
} from "@/content/legal";
import { SERVICE_REGISTER } from "@/server/services/registry";
import { STORAGE_KEYS } from "@/features/consent/storage";
import { setRateLimiter } from "@/server/services/rateLimit";
import {
  OFFICIAL_DOMAIN_SUFFIXES,
  ORDER_BASES,
  ORDER_LANES,
  ORDER_LINK_LIFETIME_HOURS,
  actHoursFor,
  decideOnOrder,
  isOfficialDomain,
  isOfficialSender,
  isOrderBasis,
  senderDomainOf,
  signOrderLink,
  verifyOrderLink,
} from "@/server/rules/legal";
import {
  orderConfirmationEmail,
  orderRecipients,
  resetContentHold,
  setContentHold,
  submitLawfulOrder,
  type ContentHoldRequest,
  type SubmitOrderInput,
} from "@/server/tickets/orders";
import { LAWFUL_ORDER_CLOCK } from "@/server/tickets/clocks";
import type { TicketGateway } from "@/server/dal/tickets";

/**
 * The six published legal documents, proved.
 *
 * Plain English: these tests read exactly what a visitor reads, and they fail
 * when something the product rules require has gone missing from a document.
 * That is the point of writing the documents as data rather than as markup —
 * a promise made on a legal page can be checked by a machine.
 *
 * What is checked here:
 *
 *  1. Each document contains everything its row in the product rules §4.7
 *     requires.
 *  2. Every document is versioned, newest first, and a material change is
 *     flagged so that the email to everybody can be sent.
 *  3. The community rules are scheduled for the yearly reminder.
 *  4. The privacy page prints the processors table generated from the service
 *     register, so a company we use but have not named cannot exist.
 *  5. The cookies page prints the storage register, key for key.
 *  6. The facts only the founder can supply live in one file, are labelled,
 *     and never reach a page as an empty box.
 *  7. Nothing anywhere reads as placeholder prose.
 */

const APP_DIR = resolve(fileURLToPath(new URL("../../", import.meta.url)));

/* ---------------------------------------------------------------------------
   Reading a document the way a visitor reads it
   ------------------------------------------------------------------------ */

/** Every word in one block, run together. */
function blockText(block: LegalBlock): string {
  switch (block.kind) {
    case "paragraph":
      return block.text;
    case "list":
      return block.items.join(" ");
    case "callout":
      return `${block.label} ${block.text}`;
    case "pairs":
      return [
        block.termLabel,
        block.valueLabel,
        ...block.rows.flatMap((row) => [row[0], row[1]]),
      ].join(" ");
    case "records":
      return [
        ...block.fields,
        ...block.rows.flatMap((row) => [row.title, ...row.values]),
      ].join(" ");
    case "slot":
      // A slot's words come from elsewhere in the code and are checked in
      // their own tests below. What matters here is that the slot is present.
      return `[slot:${block.slot}]`;
  }
}

/** Everything a reader sees on one document, as one lower-case string. */
function documentText(document: LegalDocument): string {
  return [
    document.name,
    document.lead,
    document.who,
    ...document.sections.flatMap((section) => [
      section.heading,
      ...section.blocks.map(blockText),
    ]),
    ...document.versions.map((version) => version.summary),
  ]
    .join(" ")
    .toLowerCase();
}

/** Every slot used anywhere in a document. */
function slotsIn(document: LegalDocument): string[] {
  return document.sections
    .flatMap((section) => section.blocks)
    .filter((block) => block.kind === "slot")
    .map((block) => block.slot);
}

/** Fails naming the phrase that is missing, rather than "expected true". */
function expectAllPresent(document: LegalDocument, phrases: readonly string[]) {
  const text = documentText(document);
  const missing = phrases.filter((phrase) => !text.includes(phrase.toLowerCase()));
  expect(
    missing,
    `${document.slug} is missing: ${missing.join(" · ")}`,
  ).toEqual([]);
}

const doc = (slug: LegalDocSlug) => legalDocument(slug);

/* ---------------------------------------------------------------------------
   1 · Every document says what §4.7 requires it to say
   ------------------------------------------------------------------------ */

describe("each document contains what the product rules require", () => {
  it("terms: our status, no brokerage, the banned list, the licence, 18+, India, ending an account", () => {
    expectAllPresent(doc("terms"), [
      "advertising medium",
      "not a broker",
      "never take a commission",
      "money never moves between users",
      "18 or over",
      "the laws of india",
      "permission",
      "owner-declared",
      "not a survey",
      "no fees",
      "recruiter",
      "close your account",
      "suspend or end an account",
      "appeal",
    ]);
  });

  it("terms: the whole prohibited-content list is on the page", () => {
    expectAllPresent(doc("terms"), [
      "not a real home",
      "somebody else's listing",
      "made by a computer",
      "registration charge",
      "phone numbers, email addresses",
      "religion, caste",
      "without the recruiter licence",
      "adult services",
      "intimate images",
      "pretending to be",
      "attacks the site",
    ]);
  });

  it("privacy: purposes, bases, retention, rights, the regulator and the grievance contact", () => {
    expectAllPresent(doc("privacy"), [
      "the agreement with you",
      "our legitimate interest",
      "your consent",
      "how long we keep things",
      "180 days",
      "8 years",
      "13 months",
      "download my information",
      "delete my account",
      "nominate",
      "data protection board of india",
      "information commissioner",
      "72 hours",
      "under 18",
    ]);
  });

  it("privacy: the processors table and the grievance contact are printed, not typed", () => {
    expect(slotsIn(doc("privacy"))).toContain("processors");
    expect(slotsIn(doc("privacy"))).toContain("grievance-contact");
  });

  it("cookies: every storage key, and how the question is asked by region", () => {
    expectAllPresent(doc("cookies"), [
      "european union",
      "united kingdom",
      "united states",
      "do not sell or share",
      "everywhere else",
      "no advertising pixel",
    ]);
    expect(slotsIn(doc("cookies"))).toContain("storage-keys");
  });

  it("cookies: keeps the section the footer links to for visitors in the United States", () => {
    const ids = doc("cookies").sections.map((section) => section.id);
    expect(ids).toContain("your-choices");
  });

  it("community rules: the per-mode rules, the scams and the enforcement ladder", () => {
    expectAllPresent(doc("community-rules"), [
      "never ask a seeker or a candidate for money",
      "no fees",
      "recruiter holding the licence",
      "religion, caste",
      "made by a computer must be labelled",
      "keep contact details out of listings",
      "token amount",
      "booking code",
      "registration charge",
      "appeal",
      "under review",
      "once a year",
    ]);
  });

  it("refunds: cancel any time, the one exception, the Spotlight rule and the clocks", () => {
    expectAllPresent(doc("refunds"), [
      "cancel a subscription at any time",
      "is not refunded",
      "spotlight slot never displayed",
      "refunded automatically",
      "48 hours",
      "30 days",
    ]);
    expect(slotsIn(doc("refunds"))).toContain("company-details");
  });

  it("refunds: carries the company details the payment company requires", () => {
    expect(COMPANY_DETAIL_FACT_IDS).toContain("legalName");
    expect(COMPANY_DETAIL_FACT_IDS).toContain("registrationNumber");
    expect(COMPANY_DETAIL_FACT_IDS).toContain("registeredAddress");
    expect(COMPANY_DETAIL_FACT_IDS).toContain("supportEmail");
  });

  it("accessibility: the standard, what is checked, where we fall short, and how to tell us", () => {
    expectAllPresent(doc("accessibility"), [
      "web content accessibility guidelines",
      "2.2",
      "level aa",
      "44 pixels",
      "reduce motion",
      "colour is never the only signal",
      "where we know we fall short",
      "grievance desk",
    ]);
  });
});

/* ---------------------------------------------------------------------------
   2 · Versioning, and the email a material change owes
   ------------------------------------------------------------------------ */

describe("every document is versioned in the repository", () => {
  it("has at least one version, and the newest is first", () => {
    for (const slug of LEGAL_DOC_SLUGS) {
      const versions = LEGAL_VERSIONS[slug];
      expect(versions.length, `${slug} has no version history`).toBeGreaterThan(0);

      const dates = versions.map((version) => Date.parse(version.date));
      expect(dates.some(Number.isNaN)).toBe(false);

      const sorted = [...dates].sort((a, b) => b - a);
      expect(dates, `${slug} versions are not newest-first`).toEqual(sorted);
    }
  });

  it("says what changed, in a sentence rather than a word", () => {
    for (const slug of LEGAL_DOC_SLUGS) {
      for (const version of LEGAL_VERSIONS[slug]) {
        expect(version.summary.length, `${slug} ${version.version}`).toBeGreaterThan(40);
        expect(version.version).toMatch(/^\d+\.\d+$/);
      }
    }
  });

  it("the version shown on the page is the newest one", () => {
    for (const document of LEGAL_DOCUMENTS) {
      expect(currentVersion(document.slug)).toBe(document.versions[0]);
    }
  });

  it("flags every material change so the email to users can be sent", () => {
    for (const slug of LEGAL_DOC_SLUGS) {
      for (const version of LEGAL_VERSIONS[slug]) {
        if (!version.material) continue;
        const told = version.emailedOn !== null || version.noEmailBecause !== null;
        expect(
          told,
          `${slug} ${version.version} is a material change with neither an email date nor a reason for not sending one`,
        ).toBe(true);
      }
    }
  });

  it("a material change with no email and no reason lands in the queue", () => {
    // Today's queue is empty: every document is at its first publication, and
    // there was nobody to tell. The rule itself is what is being proved here.
    expect(materialChangesAwaitingEmail()).toEqual([]);

    const pending = {
      version: "9.9",
      date: "2027-01-01",
      summary: "A pretend change, used only to prove the queue notices one.",
      material: true,
      emailedOn: null,
      noEmailBecause: null,
    } as const;

    expect(noticeState(pending)).toEqual({ kind: "due" });
  });

  it("describes each version's email state in words, never in a colour alone", () => {
    for (const slug of LEGAL_DOC_SLUGS) {
      for (const version of LEGAL_VERSIONS[slug]) {
        const state = noticeState(version);
        expect(["sent", "due", "not-owed", "minor"]).toContain(state.kind);
      }
    }
  });
});

/* ---------------------------------------------------------------------------
   3 · The yearly reminder
   ------------------------------------------------------------------------ */

describe("the community rules are scheduled for the yearly reminder", () => {
  it("is scheduled, and it is the community rules", () => {
    expect(YEARLY_REMINDERS).toHaveLength(1);
    expect(COMMUNITY_RULES_REMINDER.documentSlug).toBe("community-rules");
    expect(COMMUNITY_RULES_REMINDER.cron).toBe("0 4 8 9 *");
    expect(COMMUNITY_RULES_REMINDER.job).toBe("community-rules-yearly-reminder");
  });

  it("the page says the same date the schedule holds", () => {
    expect(documentText(doc("community-rules"))).toContain(
      COMMUNITY_RULES_REMINDER.inWords.toLowerCase(),
    );
  });

  it("works out the next date, this year or next", () => {
    const beforeIt = nextReminderDue(COMMUNITY_RULES_REMINDER, new Date("2027-01-05T00:00:00Z"));
    expect(beforeIt.toISOString()).toBe("2027-09-08T04:00:00.000Z");

    const afterIt = nextReminderDue(COMMUNITY_RULES_REMINDER, new Date("2027-09-09T00:00:00Z"));
    expect(afterIt.toISOString()).toBe("2028-09-08T04:00:00.000Z");

    const onTheDay = nextReminderDue(COMMUNITY_RULES_REMINDER, new Date("2027-09-08T04:00:00Z"));
    expect(onTheDay.toISOString()).toBe("2027-09-08T04:00:00.000Z");
  });
});

/* ---------------------------------------------------------------------------
   4 and 5 · The two generated blocks
   ------------------------------------------------------------------------ */

describe("no service and no cookie can exist without appearing on a page", () => {
  it("every company in the service register is a row on the privacy page", () => {
    expect(PROCESSOR_ROWS).toHaveLength(SERVICE_REGISTER.length);
    for (const service of SERVICE_REGISTER) {
      const row = PROCESSOR_ROWS.find((one) => one.id === service.id);
      expect(row, `${service.id} is in the register but not on the privacy page`).toBeDefined();
      expect(row?.name).toBe(service.vendor);
      expect(row?.region).toBe(service.region);
      expect(row?.region.length).toBeGreaterThan(0);
    }
  });

  it("the privacy page holds no hand-typed company name of its own", () => {
    const source = readFileSync(resolve(APP_DIR, "src/content/legal/privacy.ts"), "utf8");
    for (const service of SERVICE_REGISTER) {
      if (service.firstParty) continue;
      expect(
        source.includes(service.vendor),
        `${service.vendor} is typed into privacy.ts. Company names come from the service register.`,
      ).toBe(false);
    }
  });

  it("every stored key on a device is on the cookies page", () => {
    // The page prints the register itself, so this proves the register is not
    // empty and that the page really reaches for it.
    expect(STORAGE_KEYS.length).toBeGreaterThan(0);
    expect(slotsIn(doc("cookies"))).toContain("storage-keys");
    for (const key of STORAGE_KEYS) {
      expect(key.purpose.length).toBeGreaterThan(0);
      expect(key.lifetime.length).toBeGreaterThan(0);
      expect(key.howToChange.length).toBeGreaterThan(0);
    }
  });
});

/* ---------------------------------------------------------------------------
   6 · The founder's facts
   ------------------------------------------------------------------------ */

describe("the facts only the founder can supply", () => {
  it("live in one file, and every one of them is labelled", () => {
    for (const fact of ENTITY_FACTS) {
      expect(fact.label.length, fact.id).toBeGreaterThan(0);
      expect(fact.whatToSupply.length, fact.id).toBeGreaterThan(20);
      expect(fact.neededBy.length, fact.id).toBeGreaterThan(0);
    }
  });

  it("a fact nobody has supplied yet has an honest sentence to print instead", () => {
    for (const fact of MISSING_ENTITY_FACTS) {
      expect(fact.value).toBeNull();
      expect(
        fact.whileMissing.length,
        `${fact.id} has no sentence to print while it is missing`,
      ).toBeGreaterThan(20);
    }
  });

  it("never prints an empty box, a dash or the word null", () => {
    for (const id of [...COMPANY_DETAIL_FACT_IDS, ...GRIEVANCE_FACT_IDS]) {
      const fact = entityFact(id);
      const printed = fact.value ?? fact.whileMissing;
      expect(printed.trim().length, id).toBeGreaterThan(0);
      expect(printed.toLowerCase()).not.toContain("null");
      expect(printed).not.toBe("-");
      expect(printed.toLowerCase()).not.toContain("to be confirmed");
    }
  });

  it("names the Grievance Officer, and admits the backup is not named yet", () => {
    expect(LEGAL_ENTITY.grievanceOfficer.name).toBe("Kaif");
    expect(LEGAL_ENTITY.grievanceOfficer.role.length).toBeGreaterThan(0);
    expect(LEGAL_ENTITY.grievanceBackup).toBeNull();
    expect(entityFact("grievanceBackupName").whileMissing).toContain("Not named yet");
  });

  it("keeps the law that applies in the same one place the terms read it from", () => {
    expect(LEGAL_ENTITY.governingLaw).toBe("the laws of India");
    expect(documentText(doc("terms"))).toContain("the laws of india");
  });
});

/* ---------------------------------------------------------------------------
   7 · Housekeeping that keeps the pages usable
   ------------------------------------------------------------------------ */

describe("the pages themselves", () => {
  it("knows its own six addresses and rejects anything else", () => {
    expect(LEGAL_DOC_SLUGS).toHaveLength(6);
    for (const slug of LEGAL_DOC_SLUGS) expect(isLegalDocSlug(slug)).toBe(true);
    expect(isLegalDocSlug("terms-and-conditions")).toBe(false);
    expect(isLegalDocSlug("")).toBe(false);
    expect(isLegalDocSlug(undefined)).toBe(false);
  });

  it("gives every section a heading and an address of its own", () => {
    for (const document of LEGAL_DOCUMENTS) {
      const ids = document.sections.map((section) => section.id);
      expect(new Set(ids).size, `${document.slug} repeats a section id`).toBe(ids.length);
      for (const section of document.sections) {
        expect(section.id).toMatch(/^[a-z0-9-]+$/);
        expect(section.heading.length).toBeGreaterThan(0);
        expect(section.blocks.length, `${document.slug}/${section.id} is empty`).toBeGreaterThan(0);
      }
    }
  });

  it("says who it is for and what it is, for a search result", () => {
    for (const document of LEGAL_DOCUMENTS) {
      expect(document.metaDescription.length).toBeGreaterThan(60);
      expect(document.metaDescription.length).toBeLessThan(210);
      expect(document.lead.length).toBeGreaterThan(40);
      expect(document.who.length).toBeGreaterThan(0);
    }
  });

  it("reads as a real document, never as prose waiting to be written", () => {
    const notAllowed = [
      "lorem ipsum",
      "tbd",
      "to be confirmed",
      "coming soon",
      "your text here",
      "xxx",
      "todo",
    ];
    for (const document of LEGAL_DOCUMENTS) {
      const text = documentText(document);
      for (const phrase of notAllowed) {
        expect(text.includes(phrase), `${document.slug} contains "${phrase}"`).toBe(false);
      }
    }
  });

  it("is written to be read, not survived: no section is one long slab", () => {
    for (const document of LEGAL_DOCUMENTS) {
      for (const section of document.sections) {
        for (const block of section.blocks) {
          if (block.kind !== "paragraph") continue;
          for (const paragraph of block.text.split("\n\n")) {
            expect(
              paragraph.length,
              `${document.slug}/${section.id} has a paragraph of ${String(paragraph.length)} characters`,
            ).toBeLessThan(900);
          }
        }
      }
    }
  });
});

/* ═════════════════════════════════════════════════════════════════════════════
 * HS-030 · Legal and government orders — the fast lane
 *
 * Everything below this line is about the takedown desk: the rules in
 * `src/server/rules/legal.ts`, the intake in `src/server/tickets/orders.ts`,
 * the page at `/trust/takedown`, and the migration that opens the two doors a
 * signed-out person may use.
 *
 * The seven things proved here are the seven promises the desk makes:
 *
 *  1. an order from a recognised official address hides the content at once;
 *  2. a signed, expiring one-tap link goes to the founder and to the named
 *     backup, and the backup is skipped cleanly while nobody is named;
 *  3. an unrecognised address still gets a ticket, without the automatic hold;
 *  4. every row in the record chains a fingerprint of the row before it;
 *  5. the 3-hour and 2-hour lanes on the page come from `LAWFUL_ORDER_CLOCK`;
 *  6. ordinary users are sent to the report page instead;
 *  7. the migration only adds, so it is safe to run in order after 002.
 * ═══════════════════════════════════════════════════════════════════════════ */

/** A signing secret for the tests. Long enough to be accepted, and nowhere near real. */
const TEST_SECRET = "a-secret-only-the-tests-use-0123456789abcdef";

/* ---------------------------------------------------------------------------
   A database that records what it was asked to write
   ------------------------------------------------------------------------ */

type WrittenRow = { table: string; row: Record<string, unknown> };

/**
 * A stand-in for the database that remembers every insert.
 *
 * It answers the three shapes the ticket code uses — `insert(…)` awaited on its
 * own, `insert(…).select(…)` awaited, and `insert(…).select(…).single()` — and
 * nothing else, so a query this desk does not make would fail loudly rather
 * than quietly returning nothing.
 */
function recordingGateway(written: WrittenRow[]): TicketGateway {
  const db = {
    from(table: string) {
      return {
        insert(row: Record<string, unknown>) {
          written.push({ table, row });
          const answer = {
            data:
              table === "ticket"
                ? {
                    id: "11111111-2222-3333-4444-555555555555",
                    tracker_id: "HS-0A1B2C3D4E",
                    created_at: "2026-09-09T09:00:00.000Z",
                    acknowledged_at: "2026-09-09T09:00:00.000Z",
                  }
                : { id: "66666666-7777-8888-9999-aaaaaaaaaaaa" },
            error: null,
          };
          const selection = {
            single: () => Promise.resolve(answer),
            maybeSingle: () => Promise.resolve(answer),
            then: (resolve: (value: typeof answer) => unknown) => resolve(answer),
          };
          return {
            select: () => selection,
            then: (resolve: (value: typeof answer) => unknown) => resolve(answer),
          };
        },
      };
    },
  };

  return { db, caller: { kind: "anonymous" } } as unknown as TicketGateway;
}

/** One order, with only the parts a test cares about changed. */
function anOrder(overrides: Record<string, unknown> = {}) {
  const written: WrittenRow[] = [];
  return {
    written,
    input: {
      gateway: recordingGateway(written),
      addressKey: "test-caller",
      senderName: "Registrar, City Civil Court",
      senderEmail: "registrar@courts.gov.in",
      orderReference: "OS/2026/4412",
      basis: "court_order",
      targetType: "listing" as const,
      targetId: "aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee",
      body: "The listing at the address below is to be taken down under section 79(3)(b).",
      ...overrides,
    } as SubmitOrderInput,
  };
}

beforeEach(() => {
  process.env.ORDER_LINK_SECRET = TEST_SECRET;
  setRateLimiter(async () => ({ allowed: true, remaining: 100 }));
  resetContentHold();
});

afterEach(() => {
  delete process.env.ORDER_LINK_SECRET;
  setRateLimiter();
  resetContentHold();
});

/* ---------------------------------------------------------------------------
   Recognising an official address
   ------------------------------------------------------------------------ */

describe("who counts as an official sender", () => {
  it("reads the domain out of an address, and refuses anything that is not one", () => {
    expect(senderDomainOf("Registrar@Courts.GOV.in")).toBe("courts.gov.in");
    expect(senderDomainOf("someone@sub.department.gov.uk")).toBe("sub.department.gov.uk");
    expect(senderDomainOf("no-at-sign")).toBeNull();
    expect(senderDomainOf("@nothing-before-it.gov.in")).toBeNull();
    expect(senderDomainOf("trailing@")).toBeNull();
    expect(senderDomainOf("spaces in@gov.in")).toBeNull();
    expect(senderDomainOf(42)).toBeNull();
  });

  it("matches on whole labels, so a lookalike domain is not an official one", () => {
    // The whole point of the rule. A plain "does it end with" test would accept
    // every line in the second list, and somebody would eventually find that out.
    for (const good of ["gov.in", "courts.gov.in", "mha.nic.in", "police.uk", "x.europa.eu"]) {
      expect(isOfficialDomain(good), good).toBe(true);
    }
    for (const bad of [
      "notgov.in",
      "fakegov.uk",
      "gov.in.example.com",
      "govin",
      "gmail.com",
      "",
      null,
    ]) {
      expect(isOfficialDomain(bad), String(bad)).toBe(false);
    }
  });

  it("names only endings a private person cannot register", () => {
    // A freely bought ending on this list would let anybody hide anybody's listing.
    for (const suffix of OFFICIAL_DOMAIN_SUFFIXES) {
      expect(suffix).not.toMatch(/^(com|net|org|info|co|io|xyz)$/);
      expect(suffix.length).toBeGreaterThan(2);
    }
    expect(isOfficialSender("registrar@courts.gov.in")).toBe(true);
    expect(isOfficialSender("registrar@gmail.com")).toBe(false);
  });
});

/* ---------------------------------------------------------------------------
   1 · A verified sender hides the content immediately
   ------------------------------------------------------------------------ */

describe("an order from a verified sender domain", () => {
  it("asks for the content to be hidden before anything slower happens", async () => {
    const asked: ContentHoldRequest[] = [];
    setContentHold({
      hold(request) {
        asked.push(request);
        return Promise.resolve({ held: true });
      },
    });

    const { input, written } = anOrder();
    const outcome = await submitLawfulOrder(input);

    if (!("ok" in outcome) || !outcome.ok) throw new Error("the order was refused");
    expect(outcome.decision.domainVerified).toBe(true);
    expect(outcome.decision.holdNow).toBe(true);
    expect(outcome.held).toBe(true);

    // Asked once, for exactly the thing the order named.
    expect(asked).toHaveLength(1);
    expect(asked[0].targetType).toBe("listing");
    expect(asked[0].targetId).toBe("aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee");

    // And the record says "hide", not "no action".
    const log = written.find((entry) => entry.table === "takedown_log");
    expect(log?.row.action).toBe("hide");
    expect(log?.row.domain_verified).toBe(true);
    expect(log?.row.sender_domain).toBe("courts.gov.in");
    expect(log?.row.order_reference).toBe("OS/2026/4412");
  });

  it("still records the order when the hold itself fails", async () => {
    setContentHold({
      hold() {
        return Promise.reject(new Error("the listings table does not exist yet"));
      },
    });

    const { input, written } = anOrder();
    const outcome = await submitLawfulOrder(input);

    if (!("ok" in outcome) || !outcome.ok) throw new Error("a failed hold must not lose the order");
    expect(outcome.held).toBe(false);
    expect(written.some((entry) => entry.table === "ticket")).toBe(true);
    expect(written.some((entry) => entry.table === "takedown_log")).toBe(true);
  });

  it("is a stub until listings exist, and the stub never pretends", async () => {
    // Nothing wired in: the default port answers honestly rather than claiming
    // a hold that did not happen.
    const { input } = anOrder();
    const outcome = await submitLawfulOrder(input);

    if (!("ok" in outcome) || !outcome.ok) throw new Error("the order was refused");
    expect(outcome.decision.holdNow).toBe(true);
    expect(outcome.held).toBe(false);
  });
});

/* ---------------------------------------------------------------------------
   2 · An unverified domain still creates a ticket, without the hold
   ------------------------------------------------------------------------ */

describe("an order from a domain we cannot recognise", () => {
  it("creates the ticket and writes the record, and asks for no hold at all", async () => {
    const asked: ContentHoldRequest[] = [];
    setContentHold({
      hold(request) {
        asked.push(request);
        return Promise.resolve({ held: true });
      },
    });

    const { input, written } = anOrder({ senderEmail: "registrar@gmail.com" });
    const outcome = await submitLawfulOrder(input);

    if (!("ok" in outcome) || !outcome.ok) throw new Error("the order was refused");
    expect(outcome.decision.domainVerified).toBe(false);
    expect(outcome.held).toBe(false);
    expect(asked).toHaveLength(0);

    expect(written.some((entry) => entry.table === "ticket")).toBe(true);
    const log = written.find((entry) => entry.table === "takedown_log");
    expect(log?.row.action).toBe("no_action");
    expect(log?.row.domain_verified).toBe(false);
    expect(outcome.reference).toBe("HS-0A1B2C3D4E");
  });

  it("refuses an order that names nothing, rather than writing half of one", async () => {
    const { input, written } = anOrder({ targetId: "not-an-identifier" });
    const outcome = await submitLawfulOrder(input);

    expect("ok" in outcome && outcome.ok).toBe(false);
    expect(written).toHaveLength(0);
  });
});

/* ---------------------------------------------------------------------------
   3 · The signed, expiring one-tap link
   ------------------------------------------------------------------------ */

describe("the one-tap confirm link", () => {
  it("comes back out exactly as it went in", () => {
    const token = signOrderLink({ reference: "HS-0A1B2C3D4E", action: "confirm" });
    expect(token).not.toBeNull();

    const check = verifyOrderLink(token);
    if (!check.ok) throw new Error(`a link we signed was refused: ${check.reason}`);
    expect(check.claims.reference).toBe("HS-0A1B2C3D4E");
    expect(check.claims.action).toBe("confirm");
  });

  it("cannot be edited into a link for a different ticket", () => {
    const token = signOrderLink({ reference: "HS-0A1B2C3D4E", action: "confirm" }) ?? "";
    const [payload, signature] = token.split(".");

    // Somebody re-writes the claims and keeps the fingerprint.
    const forged = Buffer.from(
      JSON.stringify({ r: "HS-FFFFFFFFFF", a: "release", e: 4102444800 }),
      "utf8",
    )
      .toString("base64")
      .replace(/\+/g, "-")
      .replace(/\//g, "_")
      .replace(/=+$/, "");

    expect(verifyOrderLink(`${forged}.${signature}`)).toEqual({
      ok: false,
      reason: "bad-signature",
    });
    expect(verifyOrderLink(`${payload}.${signature}x`).ok).toBe(false);
    expect(verifyOrderLink("nonsense").ok).toBe(false);
    expect(verifyOrderLink(null).ok).toBe(false);
  });

  it("stops working, and stops working at the hour the settings say", () => {
    const signedAt = new Date("2026-09-09T09:00:00.000Z");
    const token = signOrderLink({ reference: "HS-0A1B2C3D4E", action: "confirm" }, signedAt);

    const hour = 60 * 60 * 1000;
    const justInside = new Date(signedAt.getTime() + ORDER_LINK_LIFETIME_HOURS * hour - hour);
    const justOutside = new Date(signedAt.getTime() + ORDER_LINK_LIFETIME_HOURS * hour + hour);

    expect(verifyOrderLink(token, justInside).ok).toBe(true);
    expect(verifyOrderLink(token, justOutside)).toEqual({ ok: false, reason: "expired" });
  });

  it("signs nothing at all when there is no secret, and says so", () => {
    delete process.env.ORDER_LINK_SECRET;
    expect(signOrderLink({ reference: "HS-0A1B2C3D4E", action: "confirm" })).toBeNull();
    expect(verifyOrderLink("anything")).toEqual({ ok: false, reason: "not-configured" });

    // A short secret is treated as no secret. A four-character one can be
    // worked out, and a link signed with it is worse than no link.
    process.env.ORDER_LINK_SECRET = "short";
    expect(signOrderLink({ reference: "HS-0A1B2C3D4E", action: "confirm" })).toBeNull();
  });
});

/* ---------------------------------------------------------------------------
   4 · Who the link goes to — the founder, and the named backup
   ------------------------------------------------------------------------ */

describe("who is told about a lawful order", () => {
  /** The entity facts as they will read once the founder has filled them in. */
  function entityWith(backup: { name: string | null; email: string | null }) {
    return {
      ...LEGAL_ENTITY,
      grievanceOfficer: {
        ...LEGAL_ENTITY.grievanceOfficer,
        email: "grievance@habitatspot.example",
      },
      grievanceBackup: backup.name,
      grievanceBackupRole: backup.name ? "Backup for the lawful-order lane" : null,
      grievanceBackupEmail: backup.email,
    } as typeof LEGAL_ENTITY;
  }

  it("skips the backup cleanly while nobody has been named", () => {
    // Exactly as the entity file reads today: the officer is the founder, and
    // the backup is null. Nothing is invented and nothing throws.
    expect(LEGAL_ENTITY.grievanceBackup).toBeNull();
    expect(() => orderRecipients()).not.toThrow();
    expect(orderRecipients().some((person) => person.role.includes("Backup"))).toBe(false);

    const officerOnly = orderRecipients(entityWith({ name: null, email: null }));
    expect(officerOnly).toHaveLength(1);
    expect(officerOnly[0].email).toBe("grievance@habitatspot.example");
  });

  it("sends to the founder and to the backup the day one is named", () => {
    const both = orderRecipients(
      entityWith({ name: "The appointed backup", email: "backup@habitatspot.example" }),
    );
    expect(both).toHaveLength(2);
    expect(both[0].name).toBe(LEGAL_ENTITY.grievanceOfficer.name);
    expect(both[1].name).toBe("The appointed backup");
    expect(both[1].email).toBe("backup@habitatspot.example");
  });

  it("never invents an address for somebody who has not published one", () => {
    // A name with no address is not a reachable backup, and an address we made
    // up is a confirmation nobody ever sees.
    const named = orderRecipients(entityWith({ name: "Somebody", email: null }));
    expect(named).toHaveLength(1);
  });

  it("puts both signed links in the message, and neither when there is no secret", () => {
    const facts = {
      recipient: { name: "Kaif", role: "Founder", email: "grievance@habitatspot.example" },
      reference: "HS-0A1B2C3D4E",
      basis: "court_order" as const,
      senderName: "Registrar, City Civil Court",
      senderDomain: "courts.gov.in",
      orderReference: "OS/2026/4412",
      decision: decideOnOrder({
        senderEmail: "registrar@courts.gov.in",
        basis: "court_order",
        targetType: "listing",
      }),
      held: true,
    };

    const message = orderConfirmationEmail(facts);
    expect(message.signed).toBe(true);
    expect(message.subject).toContain("HS-0A1B2C3D4E");
    expect(message.text).toContain("Keep it hidden");
    expect(message.text).toContain("Put it back");
    expect(message.text).toContain("/trust/takedown?t=");
    // Nothing the sender typed is quoted back into an email that can be
    // forwarded or read over a shoulder.
    expect(message.text).not.toContain("section 79(3)(b)");

    delete process.env.ORDER_LINK_SECRET;
    const unsigned = orderConfirmationEmail(facts);
    expect(unsigned.signed).toBe(false);
    expect(unsigned.text).toContain("ORDER_LINK_SECRET");
    expect(unsigned.text).not.toContain("takedown?t=");
  });
});

/* ---------------------------------------------------------------------------
   5 · The two lanes
   ------------------------------------------------------------------------ */

describe("the lanes on the takedown page", () => {
  it("is three hours and two hours, and both come from the one clock", () => {
    expect(LAWFUL_ORDER_CLOCK.resolveHours).toBe(3);
    expect(ORDER_LANES.standard.hours).toBe(LAWFUL_ORDER_CLOCK.resolveHours);
    expect(ORDER_LANES.standard.inWords).toBe("3 hours");
    expect(ORDER_LANES.urgent.hours).toBe(LAWFUL_ORDER_CLOCK.resolveHours - 1);
    expect(ORDER_LANES.urgent.inWords).toBe("2 hours");
  });

  it("puts every ground on one of the two lanes, and the fast two on the fast one", () => {
    expect(ORDER_BASES).toHaveLength(6);
    for (const spec of ORDER_BASES) {
      expect(isOrderBasis(spec.basis)).toBe(true);
      expect([ORDER_LANES.standard.hours, ORDER_LANES.urgent.hours]).toContain(spec.actHours);
    }
    expect(actHoursFor("intimate_imagery")).toBe(ORDER_LANES.urgent.hours);
    expect(actHoursFor("child_safety")).toBe(ORDER_LANES.urgent.hours);
    expect(actHoursFor("court_order")).toBe(ORDER_LANES.standard.hours);
  });

  it("reads them from the clock rather than typing them into the page", () => {
    const page = readFileSync(resolve(APP_DIR, "src/app/(info)/trust/takedown/page.tsx"), "utf8");
    expect(page).toContain("@/server/tickets/clocks");
    expect(page).toContain("ORDER_LANES");
    // No lane written out by hand. A number typed onto a page is a number that
    // can drift away from what the server does.
    expect(page).not.toMatch(/"3 hours"|'3 hours'|>3 hours|within three hours/);
    expect(page).not.toMatch(/"2 hours"|'2 hours'|>2 hours/);
  });
});

/* ---------------------------------------------------------------------------
   6 · Ordinary users are sent to the report page
   ------------------------------------------------------------------------ */

describe("the takedown page itself", () => {
  const page = readFileSync(resolve(APP_DIR, "src/app/(info)/trust/takedown/page.tsx"), "utf8");

  it("says who it is for and links an ordinary user straight to the report form", () => {
    expect(page).toContain("Who this page is for");
    expect(page).toContain('href("/trust/report")');
    expect(page).toContain("Report something instead");
    expect(page).toContain('href("/trust/grievance")');
  });

  it("carries the five sections the site plan gives it, in order", () => {
    const headings = [
      "Who this page is for",
      "Send the order",
      "What happens immediately",
      "Our clocks",
      "What we record, and for how long",
    ];
    let cursor = -1;
    for (const heading of headings) {
      const at = page.indexOf(`>\n        ${heading}`) >= 0 ? page.indexOf(heading) : page.indexOf(heading);
      expect(at, `"${heading}" is missing from the takedown page`).toBeGreaterThan(-1);
      expect(at, `"${heading}" is out of order`).toBeGreaterThan(cursor);
      cursor = at;
    }
  });

  it("describes itself to a search engine through the one metadata helper", () => {
    // Never listed — the site plan says so — which is what
    // `privatePageMetadata` writes, from the same one list robots.txt reads.
    expect(page).toContain('from "@/server/seo"');
    expect(page).toContain("privatePageMetadata({");
    expect(page).toContain('path: "/trust/takedown"');
  });
});

/* ---------------------------------------------------------------------------
   7 · The record, and the migration
   ------------------------------------------------------------------------ */

describe("the tamper-evident record", () => {
  const REPO_ROOT = resolve(APP_DIR, "..");
  const first = readFileSync(resolve(REPO_ROOT, "supabase/migrations/001_public.sql"), "utf8");
  const third = readFileSync(
    resolve(REPO_ROOT, "supabase/migrations/003_tickets_public.sql"),
    "utf8",
  );

  it("chains every row to the one before it, and refuses a change afterwards", () => {
    // The chain is the database's own job, so that a row written by anything
    // at all — our server, a console, a future job — is chained.
    expect(first).toContain("create trigger takedown_log_chain");
    expect(first).toContain("before insert on public.takedown_log");
    expect(first).toContain("takedown_log_previous_hash_key unique nulls not distinct");
    expect(first).toContain("takedown_log_row_hash_key unique");
    expect(first).toContain("create trigger takedown_log_append_only");
  });

  it("never lets the desk supply its own fingerprints", async () => {
    const { input, written } = anOrder();
    await submitLawfulOrder(input);

    const log = written.find((entry) => entry.table === "takedown_log");
    expect(log).toBeDefined();
    // `previous_hash` is the database's to write. Sending one would be an
    // attempt to choose our own place in the chain.
    expect(log?.row).not.toHaveProperty("previous_hash");
  });

  it("adds the two signed-out doors and edits nothing that already exists", () => {
    expect(third).toContain(
      "create or replace function public.ticket_public_status(p_tracker text)",
    );
    expect(third).toContain("create or replace function public.submit_report(");
    expect(third).toContain("security definer");
    expect(third).toContain("set search_path = ''");
    expect(third).toContain("grant execute on function public.ticket_public_status(text) to anon");

    // Safe to run in order after 002: it only adds, so there is no table
    // change, no removal outside the undo comment at the bottom, and every
    // definition can be run twice.
    const body = third.slice(0, third.indexOf("Undoing this migration"));
    expect(body).not.toMatch(/^\s*alter table/im);
    expect(body).not.toMatch(/^\s*drop /im);
    expect(body).not.toMatch(/^\s*create table/im);
  });

  it("shows the tracker nine columns and no tenth", () => {
    const shown = third
      .slice(third.indexOf("returns table ("), third.indexOf("language sql"))
      .toLowerCase();
    for (const column of [
      "tracker_id",
      "kind",
      "category",
      "status",
      "created_at",
      "acknowledged_at",
      "resolve_due_at",
      "resolved_at",
      "outcome",
    ]) {
      expect(shown, `the tracker is missing ${column}`).toContain(column);
    }
    // The things a forwarded link must never reveal.
    for (const column of ["detail", "email", "raised_by", "reporter_id", "target_id"]) {
      expect(shown, `the tracker must not show ${column}`).not.toContain(column);
    }
  });
});

/* ---------------------------------------------------------------------------
   The settings file names the signing secret
   ------------------------------------------------------------------------ */

describe("the settings file", () => {
  it("names ORDER_LINK_SECRET, with a line saying what it is for", () => {
    const example = readFileSync(resolve(APP_DIR, ".env.example"), "utf8");
    const at = example.indexOf("ORDER_LINK_SECRET=");
    expect(at).toBeGreaterThan(-1);
    // Every setting in that file has an explanation above it.
    expect(example.slice(0, at)).toContain("signs those links with");
    // A name reaching the browser must never hold a secret.
    expect(example).not.toContain("NEXT_PUBLIC_ORDER_LINK_SECRET");
  });
});
