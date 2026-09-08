import { SERVICE_REGISTER } from "@/server/services/registry";
import type { ServiceReach } from "@/server/services/registry";

/**
 * The processors table printed on the privacy page.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * THIS TABLE IS NOT WRITTEN BY HAND, AND IT MUST NOT BE.
 *
 * Plain English: the privacy page promises that every company involved in
 * running HabitatSpot is listed by name and region. A hand-typed table drifts —
 * a service gets added in code one week and nobody remembers the page. So the
 * rows below are built from the one place a company is ever named,
 * `src/server/services/registry.ts`. Add a service there and it appears on the
 * privacy page the same day; a service that is not there cannot be used,
 * because the page would not name it.
 *
 * To change what a row says, change the register entry, not this file.
 * ─────────────────────────────────────────────────────────────────────────────
 */

/** One row of the table a visitor reads on `/legal/privacy`. */
export type ProcessorRow = {
  /** A stable id, for the row's key and for linking to it. */
  id: string;
  /** The company's name, as it should be read aloud. */
  name: string;
  /** What we use them for, in one sentence. */
  purpose: string;
  /** Where the work physically happens. */
  region: string;
  /** What personal information reaches them. Often, and by design, "None". */
  personalData: string;
  /** Whether a visitor's own browser ever talks to them. */
  contact: string;
  /** True when this is us, not an outside company. */
  ourOwn: boolean;
};

/** How each way of reaching a service is explained to a reader. */
const CONTACT_WORDS: Record<ServiceReach, string> = {
  "server-only": "Never. Only our own servers contact them.",
  "proxied-through-us":
    "Never. Your browser asks habitatspot.com, and our server asks them, so they never see you.",
  browser: "Yes. Your browser contacts them directly while you use the site.",
};

/**
 * Every row of the processors table, in the order the register lists them —
 * the services that touch the most personal information first.
 */
export const PROCESSOR_ROWS: readonly ProcessorRow[] = SERVICE_REGISTER.map(
  (service) => ({
    id: service.id,
    name: service.vendor,
    purpose: service.purpose,
    region: service.region,
    personalData: service.personalData,
    contact: CONTACT_WORDS[service.reach],
    ourOwn: service.firstParty,
  }),
);

/**
 * The paragraph that sits above the table.
 *
 * It states the two promises the table is evidence of, in the wording the
 * product specification §4.5 uses, so the page and the specification say the
 * same thing.
 */
export const PROCESSORS_INTRODUCTION = [
  "Running HabitatSpot needs a small number of other companies — a database, somewhere to send email from, a map. Every one of them is named below, with the country its work happens in and exactly what of yours reaches it.",
  "Two of those rows deserve pointing at. The map and the address search never see you: your browser asks habitatspot.com, and our own server asks them, so nobody outside learns which street you were looking at. And the typefaces this page is set in are our own files, served from our own address — no font company is told that you are reading.",
  "This table is generated from the same list the site itself works from, so it cannot fall behind. A company that is not on it is a company we do not use.",
].join("\n\n");

/** The heading each column gets, kept beside the rows so they cannot disagree. */
export const PROCESSOR_COLUMNS = [
  { key: "name", label: "Who" },
  { key: "purpose", label: "What we use them for" },
  { key: "region", label: "Where" },
  { key: "personalData", label: "What of yours reaches them" },
  { key: "contact", label: "Does your browser contact them?" },
] as const;

/** The outside companies only, for the short summary above the full table. */
export const OUTSIDE_PROCESSOR_COUNT = PROCESSOR_ROWS.filter(
  (row) => !row.ourOwn,
).length;
