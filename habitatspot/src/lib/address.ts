/**
 * The address form, which is a different shape in every country.
 *
 * Plain English: an Indian address has a State and a six-digit PIN code. An
 * American one has a State and a ZIP code. A British one has an optional County
 * and a postcode with letters in it. An address in Dubai has an Emirate and no
 * postcode at all. Hard-coding the Indian shape and calling it "the address
 * form" is the single most common way a global product tells everyone outside
 * the founder's country that it was not built for them (spec §6).
 *
 * So the form is described here as data, one row per country, and the page
 * renders whatever the row says: which fields exist, what each one is called,
 * which are required, and what a postcode may look like. A country we have no
 * row for falls back to a sensible neutral shape — "Region" and "Postcode",
 * both optional — never to India's.
 *
 * Two things this file deliberately does not do. It never rejects an address
 * because a postcode "looks foreign", and it never checks a postcode against a
 * real-world database. It checks shape, and only where the country genuinely
 * has one.
 */

import { z } from "zod";

import { normaliseDigits } from "@/lib/locale";
import { DEFAULT_REGION, isCountryCode } from "@/lib/region";

/** Every line an address can have. Not every country uses every one. */
export const ADDRESS_FIELD_NAMES = [
  "line1",
  "line2",
  "landmark",
  "locality",
  "city",
  "region",
  "postcode",
] as const;

export type AddressFieldName = (typeof ADDRESS_FIELD_NAMES)[number];

/** One line of the form, described so the page can simply render it. */
export type AddressField = {
  readonly name: AddressFieldName;
  /** What the label says in this country: "State", "Province", "County". */
  readonly label: string;
  readonly required: boolean;
  /** The browser's own autofill hint, so a saved address fills in one tap. */
  readonly autoComplete: string;
  readonly maxLength: number;
  /** A plain-words hint under the field, when there is something useful to say. */
  readonly hint?: string;
  /** The shape a postcode takes here, written as a regular expression. */
  readonly pattern?: string;
};

/** The whole form for one country. */
export type AddressShape = {
  readonly country: string;
  /** The fields, in the order the form shows them. */
  readonly fields: readonly AddressField[];
  /** What the region line is called here, or `null` if there is not one. */
  readonly regionLabel: string | null;
  /** What the postcode is called here, or `null` if the country has none. */
  readonly postcodeLabel: string | null;
};

/** An address as it is typed and stored. Every line is optional but `line1`. */
export type AddressValue = {
  readonly country: string;
} & Partial<Record<AddressFieldName, string>>;

/** Where the postcode sits when the address is written out for reading. */
type PostcodePlacement = "after-city" | "before-city" | "own-line";

/** What one country changes about the standard form. */
type CountryAddressRule = {
  readonly regionLabel?: string | null;
  readonly regionRequired?: boolean;
  readonly cityLabel?: string;
  readonly postcodeLabel?: string | null;
  readonly postcodeRequired?: boolean;
  readonly postcodePattern?: string;
  readonly postcodeHint?: string;
  readonly postcodePlacement?: PostcodePlacement;
};

/** A country rule with every gap already filled in. */
type ResolvedAddressRule = {
  readonly regionLabel: string | null;
  readonly regionRequired: boolean;
  readonly cityLabel: string;
  readonly postcodeLabel: string | null;
  readonly postcodeRequired: boolean;
  readonly postcodePlacement: PostcodePlacement;
  readonly postcodePattern?: string;
  readonly postcodeHint?: string;
};

/**
 * The neutral shape, used by every country we have not written a row for.
 *
 * "Region" and "Postcode", both optional. Nothing Indian about it, which is the
 * whole point.
 */
const DEFAULT_RULE: ResolvedAddressRule = {
  regionLabel: "Region",
  regionRequired: false,
  cityLabel: "Town or city",
  postcodeLabel: "Postcode",
  postcodeRequired: false,
  postcodePlacement: "after-city",
};

/**
 * What each country calls its parts, and what its postcode looks like.
 *
 * Adding a country is one row. Getting a row wrong shows the wrong label; it
 * can never block anybody from posting, because nothing here is required unless
 * the row says so.
 */
const COUNTRY_RULES: Readonly<Record<string, CountryAddressRule>> = {
  IN: {
    regionLabel: "State",
    regionRequired: true,
    postcodeLabel: "PIN code",
    postcodeRequired: true,
    postcodePattern: "^[1-9][0-9]{5}$",
    postcodeHint: "Six digits, for example 411001",
  },
  US: {
    regionLabel: "State",
    regionRequired: true,
    postcodeLabel: "ZIP code",
    postcodeRequired: true,
    postcodePattern: "^[0-9]{5}(-[0-9]{4})?$",
    postcodeHint: "Five digits, or ZIP+4",
  },
  CA: {
    regionLabel: "Province or territory",
    regionRequired: true,
    postcodeLabel: "Postal code",
    postcodeRequired: true,
    postcodePattern: "^[A-Z][0-9][A-Z] ?[0-9][A-Z][0-9]$",
    postcodeHint: "For example K1A 0B1",
  },
  GB: {
    regionLabel: "County",
    regionRequired: false,
    postcodeLabel: "Postcode",
    postcodeRequired: true,
    postcodePattern: "^[A-Z]{1,2}[0-9][A-Z0-9]? ?[0-9][A-Z]{2}$",
    postcodeHint: "For example SW1A 1AA",
    postcodePlacement: "own-line",
  },
  IE: {
    regionLabel: "County",
    regionRequired: true,
    postcodeLabel: "Eircode",
    postcodeRequired: false,
    postcodeHint: "Optional",
  },
  AU: {
    regionLabel: "State or territory",
    regionRequired: true,
    postcodePattern: "^[0-9]{4}$",
    postcodeRequired: true,
  },
  NZ: { regionLabel: "Region", postcodePattern: "^[0-9]{4}$" },
  SG: {
    regionLabel: null,
    postcodePattern: "^[0-9]{6}$",
    postcodeRequired: true,
  },
  AE: { regionLabel: "Emirate", regionRequired: true, postcodeLabel: null },
  QA: { regionLabel: "Municipality", postcodeLabel: null },
  HK: { regionLabel: "District", regionRequired: true, postcodeLabel: null },
  JP: {
    regionLabel: "Prefecture",
    regionRequired: true,
    postcodeRequired: true,
    postcodePattern: "^[0-9]{3}-?[0-9]{4}$",
    postcodePlacement: "before-city",
  },
  CN: {
    regionLabel: "Province",
    regionRequired: true,
    postcodePattern: "^[0-9]{6}$",
  },
  MY: { regionLabel: "State", postcodePattern: "^[0-9]{5}$" },
  LK: { regionLabel: "Province", postcodePattern: "^[0-9]{5}$" },
  BD: { regionLabel: "Division", postcodePattern: "^[0-9]{4}$" },
  NP: { regionLabel: "Province", postcodePattern: "^[0-9]{5}$" },
  PK: { regionLabel: "Province", postcodePattern: "^[0-9]{5}$" },
  DE: {
    regionLabel: null,
    postcodeRequired: true,
    postcodePattern: "^[0-9]{5}$",
    postcodePlacement: "before-city",
  },
  FR: {
    regionLabel: null,
    postcodeRequired: true,
    postcodePattern: "^[0-9]{5}$",
    postcodePlacement: "before-city",
  },
  ES: {
    regionLabel: "Province",
    postcodeRequired: true,
    postcodePattern: "^[0-9]{5}$",
    postcodePlacement: "before-city",
  },
  IT: {
    regionLabel: "Province",
    postcodeRequired: true,
    postcodePattern: "^[0-9]{5}$",
    postcodePlacement: "before-city",
  },
  NL: {
    regionLabel: null,
    postcodeRequired: true,
    postcodePattern: "^[0-9]{4} ?[A-Z]{2}$",
    postcodePlacement: "before-city",
  },
  BE: {
    regionLabel: null,
    postcodePattern: "^[0-9]{4}$",
    postcodePlacement: "before-city",
  },
  PT: {
    regionLabel: null,
    postcodePattern: "^[0-9]{4}-?[0-9]{3}$",
    postcodePlacement: "before-city",
  },
  PL: {
    regionLabel: "Voivodeship",
    postcodePattern: "^[0-9]{2}-?[0-9]{3}$",
    postcodePlacement: "before-city",
  },
  SE: {
    regionLabel: null,
    postcodePattern: "^[0-9]{3} ?[0-9]{2}$",
    postcodePlacement: "before-city",
  },
  CH: {
    regionLabel: "Canton",
    postcodePattern: "^[0-9]{4}$",
    postcodePlacement: "before-city",
  },
  AT: {
    regionLabel: null,
    postcodePattern: "^[0-9]{4}$",
    postcodePlacement: "before-city",
  },
  BR: {
    regionLabel: "State",
    regionRequired: true,
    postcodeLabel: "CEP",
    postcodeRequired: true,
    postcodePattern: "^[0-9]{5}-?[0-9]{3}$",
  },
  MX: { regionLabel: "State", postcodePattern: "^[0-9]{5}$" },
  ZA: { regionLabel: "Province", postcodePattern: "^[0-9]{4}$" },
  NG: { regionLabel: "State", postcodeRequired: false },
  KE: { regionLabel: "County", postcodeRequired: false },
  AR: { regionLabel: "Province", postcodePattern: "^[A-Z]?[0-9]{4}[A-Z]{0,3}$" },
};

/** The rule for a country, or the neutral one. */
function ruleFor(country: string | null | undefined): ResolvedAddressRule {
  const code = isCountryCode(country)
    ? country.toUpperCase()
    : DEFAULT_REGION.country;
  const rule = COUNTRY_RULES[code] ?? {};
  return {
    ...DEFAULT_RULE,
    ...rule,
    regionLabel:
      rule.regionLabel === undefined ? DEFAULT_RULE.regionLabel : rule.regionLabel,
    postcodeLabel:
      rule.postcodeLabel === undefined
        ? DEFAULT_RULE.postcodeLabel
        : rule.postcodeLabel,
  };
}

/** The two-letter country code we will actually use for a shape. */
function countryOf(country: string | null | undefined): string {
  return isCountryCode(country) ? country.toUpperCase() : DEFAULT_REGION.country;
}

/** What the region line is called here, or `null` where there is not one. */
export function regionLabelFor(country: string): string | null {
  return ruleFor(country).regionLabel;
}

/** What the postcode is called here, or `null` where the country has none. */
export function postcodeLabelFor(country: string): string | null {
  return ruleFor(country).postcodeLabel;
}

/** Does this country use a postcode at all? */
export function hasPostcode(country: string): boolean {
  return ruleFor(country).postcodeLabel !== null;
}

/**
 * The whole form for one country: which lines exist, what they are called and
 * which of them are required. A page renders this and nothing else.
 */
export function addressShapeFor(country: string): AddressShape {
  const rule = ruleFor(country);
  const code = countryOf(country);

  const fields: AddressField[] = [
    {
      name: "line1",
      label: "Address",
      required: true,
      autoComplete: "address-line1",
      maxLength: 120,
    },
    {
      name: "line2",
      label: "Flat, floor or building (optional)",
      required: false,
      autoComplete: "address-line2",
      maxLength: 120,
    },
    {
      name: "landmark",
      label: "Nearby landmark (optional)",
      required: false,
      autoComplete: "address-line3",
      maxLength: 120,
    },
    {
      name: "locality",
      label: "Area or neighbourhood (optional)",
      required: false,
      autoComplete: "address-level3",
      maxLength: 80,
    },
    {
      name: "city",
      label: rule.cityLabel,
      required: true,
      autoComplete: "address-level2",
      maxLength: 80,
    },
  ];

  if (rule.regionLabel !== null) {
    fields.push({
      name: "region",
      label: rule.regionRequired
        ? rule.regionLabel
        : `${rule.regionLabel} (optional)`,
      required: rule.regionRequired,
      autoComplete: "address-level1",
      maxLength: 80,
    });
  }

  if (rule.postcodeLabel !== null) {
    fields.push({
      name: "postcode",
      label: rule.postcodeRequired
        ? rule.postcodeLabel
        : `${rule.postcodeLabel} (optional)`,
      required: rule.postcodeRequired,
      autoComplete: "postal-code",
      maxLength: 16,
      ...(rule.postcodeHint ? { hint: rule.postcodeHint } : {}),
      ...(rule.postcodePattern ? { pattern: rule.postcodePattern } : {}),
    });
  }

  return {
    country: code,
    fields,
    regionLabel: rule.regionLabel,
    postcodeLabel: rule.postcodeLabel,
  };
}

/** Countries that print a space before the last few characters of a postcode. */
const SPACED_POSTCODE_TAILS: Readonly<Record<string, number>> = {
  GB: 3,
  CA: 3,
  NL: 2,
  SE: 2,
};

/**
 * Tidy a postcode the way that country writes it: one space at most, and upper
 * case where the postcode contains letters. Digits from any keyboard are folded
 * first, so a PIN code typed on a Devanagari keyboard is still a PIN code.
 */
export function normalisePostcode(value: string, country: string): string {
  const compact = normaliseDigits(value)
    .toUpperCase()
    .replace(/\s+/g, "")
    .trim();
  // Britain, Canada, the Netherlands and Sweden write one space before the last
  // few characters, however it was typed. Everywhere else a space inside a
  // postcode is a typing slip, so it is simply dropped.
  const tailLength = SPACED_POSTCODE_TAILS[countryOf(country)];
  if (tailLength !== undefined && compact.length > tailLength) {
    return `${compact.slice(0, -tailLength)} ${compact.slice(-tailLength)}`;
  }
  return compact;
}

/**
 * The address form as a schema, built from that country's own shape.
 *
 * Every server function checks its input with one of these before it touches
 * the database, which is the house rule for every input on the site.
 */
export function addressSchemaFor(country: string) {
  const shape = addressShapeFor(country);
  const entries: Record<string, z.ZodType> = {};

  for (const field of shape.fields) {
    let rule = z.string().trim().max(field.maxLength, "That is too long.");

    if (field.name === "postcode" && field.pattern) {
      rule = rule.regex(
        new RegExp(field.pattern),
        `That does not look like a ${shape.postcodeLabel ?? "postcode"}.`,
      );
    }

    entries[field.name] = field.required
      ? rule.min(1, "This is needed.")
      : rule.optional();
  }

  return z.object(entries);
}

/** What came back from checking an address. */
export type AddressCheckResult =
  | { readonly ok: true; readonly value: AddressValue }
  | {
      readonly ok: false;
      readonly errors: Partial<Record<AddressFieldName, string>>;
    };

/**
 * Check a typed address against its own country's shape.
 *
 * The postcode is tidied before it is checked, so "sw1a1aa" passes and is
 * stored as "SW1A 1AA". A country with no postcode has no postcode field, so
 * there is nothing to fail.
 */
export function validateAddress(
  value: AddressValue,
  country: string = value.country,
): AddressCheckResult {
  const code = countryOf(country);
  const shape = addressShapeFor(code);

  const cleaned: Record<string, string> = {};
  for (const field of shape.fields) {
    const raw = value[field.name];
    if (typeof raw !== "string") continue;
    const tidy =
      field.name === "postcode" ? normalisePostcode(raw, code) : raw.trim();
    if (tidy.length > 0) cleaned[field.name] = tidy;
  }

  const parsed = addressSchemaFor(code).safeParse(cleaned);
  if (!parsed.success) {
    const errors: Partial<Record<AddressFieldName, string>> = {};
    for (const issue of parsed.error.issues) {
      const name = issue.path[0];
      if (typeof name === "string") {
        errors[name as AddressFieldName] ??= issue.message;
      }
    }
    return { ok: false, errors };
  }

  return {
    ok: true,
    value: { ...(parsed.data as Partial<Record<AddressFieldName, string>>), country: code },
  };
}

/** The country's name in the reader's language, or the code if we cannot say. */
export function countryName(country: string, locale = "en-IN"): string {
  const code = countryOf(country);
  try {
    const names = new Intl.DisplayNames([locale], {
      type: "region",
      fallback: "code",
    });
    const name = names.of(code);
    // "ZZ" is the code the standard reserves for "we do not know", and its name
    // is a phrase no reader should ever see on an address. A code we cannot
    // name is shown as the code itself.
    if (!name || name === names.of("ZZ")) return code;
    return name;
  } catch {
    return code;
  }
}

/**
 * The address written out for reading, one line at a time.
 *
 * The order follows the country: Berlin writes "10115 Berlin", Austin writes
 * "Austin, TX 78701", London puts the postcode on its own line. The country
 * name comes last, in the reader's own language.
 */
export function formatAddressLines(
  value: AddressValue,
  options: { locale?: string; includeCountry?: boolean } = {},
): string[] {
  const { locale = "en-IN", includeCountry = true } = options;
  const code = countryOf(value.country);
  const rule = ruleFor(code);

  const take = (name: AddressFieldName): string | null => {
    const raw = value[name];
    return typeof raw === "string" && raw.trim().length > 0 ? raw.trim() : null;
  };

  const lines: string[] = [];
  for (const name of ["line1", "line2", "landmark", "locality"] as const) {
    const line = take(name);
    if (line) lines.push(line);
  }

  const city = take("city");
  const region = rule.regionLabel === null ? null : take("region");
  const typedPostcode = rule.postcodeLabel === null ? null : take("postcode");
  const postcode =
    typedPostcode === null ? null : normalisePostcode(typedPostcode, code);

  if (rule.postcodePlacement === "before-city") {
    const cityLine = [postcode, city].filter(Boolean).join(" ");
    if (cityLine) lines.push(cityLine);
    if (region) lines.push(region);
  } else if (rule.postcodePlacement === "own-line") {
    const cityLine = [city, region].filter(Boolean).join(", ");
    if (cityLine) lines.push(cityLine);
    if (postcode) lines.push(postcode);
  } else {
    const cityLine = [city, [region, postcode].filter(Boolean).join(" ")]
      .filter((part) => part && part.length > 0)
      .join(", ");
    if (cityLine) lines.push(cityLine);
  }

  if (includeCountry) lines.push(countryName(code, locale));
  return lines;
}

/** The same address on one line, for a card or a chat row. */
export function formatAddressOneLine(
  value: AddressValue,
  options: { locale?: string; includeCountry?: boolean } = {},
): string {
  return formatAddressLines(value, options).join(", ");
}
