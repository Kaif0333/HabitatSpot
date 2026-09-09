import { AREA_UNITS, AREA_UNIT_LABELS, type AreaUnit } from "@/lib/units";
import { MODES, type Mode } from "@/lib/mode";

/**
 * The search bar, described as data rather than as three separate components.
 *
 * Plain English: HabitatSpot asks three different opening questions.
 *
 *   Stay — where, what you can pay, by the month or by the night, who it is for
 *   Buy  — where, how big a plot, how much, and what the land is classified as
 *   Jobs — what work, where, and what kind of arrangement
 *
 * There is one search bar on the site and it reads this file to decide which
 * boxes to draw. Writing it three times would mean fixing every fault three
 * times, and the three would slowly stop feeling like one product.
 *
 * Every `key` below is the name the answer takes in the web address, so a
 * search can be copied to somebody else and open exactly the same results.
 * Those names come from `src/features/mode-registry.ts`, which is where the
 * results page reads its filter list from — the two must agree.
 *
 * There is no React in this file on purpose: it is plain data, so the unit
 * tests can read it without starting a browser.
 */

/** One choice in a list: what is stored, and what a person reads. */
export type SearchOption = {
  /** What travels in the web address. An empty value means "no preference". */
  value: string;
  /** What a person reads on the screen. */
  label: string;
};

/** The kinds of box the search bar knows how to draw. */
export type SearchFieldKind =
  | "place"
  | "text"
  | "amount"
  | "measure"
  | "choice"
  | "toggle";

type FieldBase = {
  kind: SearchFieldKind;
  /** The name this answer takes in the web address. */
  key: string;
  /** The words above the box. Never hidden — a box with no label is a guess. */
  label: string;
  /** The quiet line under the box. Shown on the full-size bar only. */
  description: string;
};

export type SearchField =
  /** Type a place; suggestions arrive from our own address-lookup doorway. */
  | (FieldBase & { kind: "place"; placeholder: string })
  /** Plain words: a job title, a skill, an employer. */
  | (FieldBase & { kind: "text"; placeholder: string })
  /** An amount of money, in the reader's own currency. */
  | (FieldBase & { kind: "amount"; placeholder: string })
  /** A size, with the unit beside it, because land is measured four ways. */
  | (FieldBase & {
      kind: "measure";
      placeholder: string;
      /** The name the unit takes in the web address. */
      unitKey: string;
      units: readonly SearchOption[];
    })
  /** One from a short list, drawn as a select. */
  | (FieldBase & { kind: "choice"; options: readonly SearchOption[] })
  /** One from two, drawn as a pair of side-by-side buttons. */
  | (FieldBase & {
      kind: "toggle";
      options: readonly SearchOption[];
      /** The one that is already chosen when nobody has said otherwise. */
      fallback: string;
    });

/** Everything one mode's search bar needs. */
export type SearchShape = {
  mode: Mode;
  /** What a screen reader announces for the whole form. */
  label: string;
  /** The words on the button. Never just "Go". */
  submitLabel: string;
  /**
   * One honest line under the bar. Each one is a promise made elsewhere in the
   * product, repeated at the moment a person is about to search on it.
   */
  note: string;
  fields: readonly SearchField[];
};

/** "no preference", written once. */
const ANY: SearchOption = { value: "", label: "No preference" };

/** The four units land is measured in, ready for a select. */
const AREA_UNIT_OPTIONS: readonly SearchOption[] = AREA_UNITS.map((unit) => ({
  value: unit,
  label: AREA_UNIT_LABELS[unit].many,
}));

/**
 * Who a room is for. The stored values are the ones the listing itself uses
 * (product spec §2.3: single, double, triple, family); the words are the ones
 * a person would actually say out loud.
 */
const OCCUPANCY_OPTIONS: readonly SearchOption[] = [
  ANY,
  { value: "single", label: "Just me" },
  { value: "double", label: "Two of us" },
  { value: "triple", label: "Three sharing" },
  { value: "family", label: "A family" },
];

/** How the rent is counted. Two options, so they sit side by side. */
const BASIS_OPTIONS: readonly SearchOption[] = [
  { value: "monthly", label: "By the month" },
  { value: "daily", label: "By the night" },
];

/** What the land is classified as (product spec §2.3). */
const CLASSIFICATION_OPTIONS: readonly SearchOption[] = [
  ANY,
  { value: "residential", label: "Residential" },
  { value: "agricultural", label: "Agricultural" },
  { value: "commercial", label: "Commercial" },
  { value: "industrial", label: "Industrial" },
  { value: "converted", label: "Converted from agricultural" },
];

/** The kind of working arrangement (product spec §2.3, employment_type). */
const JOB_TYPE_OPTIONS: readonly SearchOption[] = [
  ANY,
  { value: "full-time", label: "Full time" },
  { value: "part-time", label: "Part time" },
  { value: "contract", label: "Contract" },
  { value: "internship", label: "Internship" },
  { value: "temporary", label: "Temporary" },
];

export const SEARCH_SHAPES: Readonly<Record<Mode, SearchShape>> = {
  stay: {
    mode: "stay",
    label: "Search rooms, PGs and flats",
    submitLabel: "Find a place",
    note: "Every figure on a Stay listing is the all-in first month — rent, deposit, maintenance and bills added up, not a headline rent.",
    fields: [
      {
        kind: "place",
        key: "where",
        label: "Where",
        placeholder: "An area, a city or a landmark",
        description: "Type a few letters and pick a place from the list.",
      },
      {
        kind: "amount",
        key: "budget",
        label: "Budget, all in",
        placeholder: "Your top figure",
        description: "The most you want to pay, everything included.",
      },
      {
        kind: "toggle",
        key: "basis",
        label: "How you pay",
        description: "The same room can be a night or a year.",
        options: BASIS_OPTIONS,
        fallback: "monthly",
      },
      {
        kind: "choice",
        key: "occupancy",
        label: "Who it is for",
        description: "Rooms are listed as single, shared or family.",
        options: OCCUPANCY_OPTIONS,
      },
    ],
  },

  buy: {
    mode: "buy",
    label: "Search land and property for sale",
    submitLabel: "Find land",
    note: "Every plot shows the total price and the price per unit. An owner's boundary is an indicative drawing, not a survey.",
    fields: [
      {
        kind: "place",
        key: "where",
        label: "Where",
        placeholder: "An area or a city",
        description: "Type a few letters and pick a place from the list.",
      },
      {
        kind: "measure",
        key: "area",
        unitKey: "area-unit",
        label: "Plot area, from",
        placeholder: "Smallest you would take",
        description: "Measured your way; the listing shows both.",
        units: AREA_UNIT_OPTIONS,
      },
      {
        kind: "amount",
        key: "price",
        label: "Price, up to",
        placeholder: "Your top figure",
        description: "The whole price, not a monthly instalment.",
      },
      {
        kind: "choice",
        key: "classification",
        label: "Land classification",
        description: "What the land is on paper, as the owner declares it.",
        options: CLASSIFICATION_OPTIONS,
      },
    ],
  },

  jobs: {
    mode: "jobs",
    label: "Search jobs",
    submitLabel: "Find work",
    note: "Applying is free and always will be. No employer on HabitatSpot may ask a candidate for money.",
    fields: [
      {
        kind: "text",
        key: "role",
        label: "Role or keyword",
        placeholder: "Delivery rider, telecaller, electrician",
        description: "The job title, or any word from the posting.",
      },
      {
        kind: "place",
        key: "where",
        label: "Where",
        placeholder: "A city, or type remote",
        description: "Type a few letters and pick a place from the list.",
      },
      {
        kind: "choice",
        key: "type",
        label: "Job type",
        description: "Full time through to a short contract.",
        options: JOB_TYPE_OPTIONS,
      },
    ],
  },
};

/** One mode's search bar, in one call. */
export function searchShape(mode: Mode): SearchShape {
  return SEARCH_SHAPES[mode];
}

/** Every name this mode's search bar writes into the web address. */
export function searchKeys(mode: Mode): readonly string[] {
  return SEARCH_SHAPES[mode].fields.flatMap((field) =>
    field.kind === "measure" ? [field.key, field.unitKey] : [field.key],
  );
}

/** The three modes, re-exported so a caller needs only this file. */
export { MODES };
export type { Mode, AreaUnit };
