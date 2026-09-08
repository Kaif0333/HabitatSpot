import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

import * as address from "@/lib/address";
import * as format from "@/lib/format";
import * as locale from "@/lib/locale";
import * as money from "@/lib/money";
import * as phone from "@/lib/phone";
import * as units from "@/lib/units";

/**
 * Money, locale, units, addresses, phone numbers and formatting.
 *
 * Plain English: these are the six small files every price, area, date and
 * address on the site passes through. They have no database and no browser
 * behind them, so they can be checked exactly — which is the point, because a
 * rounding mistake here is a wrong price on a page somebody acts on.
 *
 * The last block in this file is a guard: it reads the six files, lists every
 * function they hand out, and fails if one of them is not named anywhere in
 * these tests. A function added next month is covered the moment it is saved,
 * because nobody has to remember to come back here.
 */

/** A fixed moment, so nothing in this file depends on when it is run. */
const NOW = new Date("2026-09-08T12:00:00.000Z");

/** A rate table stamped at that same moment: fresh by definition. */
const FRESH_RATES: money.RateTable = {
  base: "EUR",
  rates: { INR: 90, GBP: 0.85, USD: 1.1, JPY: 160 },
  fetchedAt: NOW.toISOString(),
};

/** The same rates, fetched five days earlier: too old to quote. */
const STALE_RATES: money.RateTable = {
  ...FRESH_RATES,
  fetchedAt: new Date("2026-09-03T12:00:00.000Z").toISOString(),
};

// ---------------------------------------------------------------------------
// locale.ts — who is reading
// ---------------------------------------------------------------------------

describe("locale", () => {
  it("builds a formatting tag from the country, and never hard-codes one", () => {
    expect(locale.localeFor("IN")).toBe("en-IN");
    expect(locale.localeFor("gb")).toBe("en-GB");
    expect(locale.localeFor("BR", "pt")).toBe("pt-BR");
    // Nonsense in, the default country out — never a crash.
    expect(locale.localeFor(null)).toBe(locale.DEFAULT_LOCALE);
    expect(locale.localeFor("XX")).toBe(`${locale.DEFAULT_LANGUAGE}-IN`);
  });

  it("knows a language code from a shape that is not one", () => {
    expect(locale.isLanguageCode("en")).toBe(true);
    expect(locale.isLanguageCode("eng")).toBe(true);
    expect(locale.isLanguageCode("english")).toBe(false);
    expect(locale.isLanguageCode(7)).toBe(false);
    expect(locale.languageOf("en-IN")).toBe("en");
    expect(locale.languageOf("")).toBe("en");
  });

  it("is ready for a right-to-left language without being one today", () => {
    expect(locale.directionFor("en-IN")).toBe("ltr");
    expect(locale.directionFor("ar-AE")).toBe("rtl");
    expect(locale.directionFor("ur-PK")).toBe("rtl");
  });

  it("only trusts a time zone the browser actually knows", () => {
    expect(locale.isValidTimeZone("Europe/London")).toBe(true);
    expect(locale.isValidTimeZone("Mars/Olympus")).toBe(false);
    expect(locale.isValidTimeZone(undefined)).toBe(false);
    expect(locale.resolveTimeZone("Europe/London")).toBe("Europe/London");
    expect(locale.resolveTimeZone("Mars/Olympus")).toBe(locale.IST_TIME_ZONE);
  });

  it("measures how far a zone is from UTC at a given moment", () => {
    expect(locale.offsetMinutesAt(locale.IST_TIME_ZONE, NOW)).toBe(330);
    expect(locale.offsetMinutesAt("UTC", NOW)).toBe(0);
    // British summer time is still running on this date.
    expect(locale.offsetMinutesAt("Europe/London", NOW)).toBe(60);
    expect(locale.MILLISECONDS_PER_MINUTE).toBe(60_000);
  });

  it("spots two zones showing the same clock reading", () => {
    expect(locale.isSameTimeZone("Asia/Kolkata", "Asia/Colombo", NOW)).toBe(true);
    expect(locale.isSameTimeZone("Asia/Kolkata", "Europe/London", NOW)).toBe(
      false,
    );
  });

  it("folds digits from any keyboard back to plain ones", () => {
    expect(locale.normaliseDigits("١٢٣")).toBe("123"); // Arabic-Indic
    expect(locale.normaliseDigits("۴۵۶")).toBe("456"); // Persian
    expect(locale.normaliseDigits("१२३")).toBe("123"); // Devanagari
    // One and a half, not fifteen. This one costs real money when it is wrong.
    expect(locale.normaliseDigits("1٫5")).toBe("1.5");
    expect(locale.normaliseDigits("1 234")).toBe("1234");
    expect(locale.normaliseDigits("−5")).toBe("-5");
    expect(locale.normaliseDigits("Pune 411001")).toBe("Pune 411001");
  });

  it("gathers everything a page needs to format, in one object", () => {
    const settings = locale.resolveLocaleSettings(
      { country: "GB", currency: "GBP", units: "imperial", regionClass: "uk" },
      "Europe/London",
    );
    expect(settings).toMatchObject({
      locale: "en-GB",
      language: "en",
      country: "GB",
      currency: "GBP",
      timeZone: "Europe/London",
      direction: "ltr",
    });
    // No time zone from the browser: Indian time, honestly labelled.
    expect(locale.resolveLocaleSettings().timeZone).toBe(locale.IST_TIME_ZONE);
  });
});

// ---------------------------------------------------------------------------
// money.ts — whole minor units and a code, never a decimal, never a symbol
// ---------------------------------------------------------------------------

describe("money", () => {
  it("scales by the currency's own exponent, never by a hard-coded hundred", () => {
    expect(money.minorUnitsPerMajor("INR")).toBe(100);
    expect(money.minorUnitsPerMajor("JPY")).toBe(1);
    expect(money.minorUnitsPerMajor("KWD")).toBe(1000);
    expect(money.currencyExponent("USD")).toBe(2);
    expect(money.currencyExponent("VND")).toBe(0);
    expect(money.CURRENCY_EXPONENTS.BHD).toBe(3);
  });

  it("refuses a currency it does not ship instead of guessing at two decimals", () => {
    expect(money.isKnownCurrency("INR")).toBe(true);
    expect(money.isKnownCurrency("ZZZ")).toBe(false);
    expect(money.isKnownCurrency(42)).toBe(false);
    expect(() => money.minorUnitsPerMajor("ZZZ")).toThrow(
      money.UnknownCurrencyError,
    );
    expect(() => money.currencyExponent("ZZZ")).toThrow(
      money.UnknownCurrencyError,
    );
  });

  it("holds a price as whole minor units and a code", () => {
    expect(money.money(29_900, "inr")).toEqual({
      minor: 29_900,
      currency: "INR",
    });
    expect(money.zeroMoney("GBP")).toEqual({ minor: 0, currency: "GBP" });
    // A decimal is a bug caught here, not a rounding error found in an invoice.
    expect(() => money.money(299.5, "INR")).toThrow(TypeError);
    expect(() => money.money(100, "ZZZ")).toThrow(money.UnknownCurrencyError);
  });

  it("reads an amount a person typed, in any script, and rounds once", () => {
    expect(money.parseMoney("299", "INR")).toEqual({
      ok: true,
      value: { minor: 29_900, currency: "INR" },
    });
    expect(money.parseMoney("4.50", "GBP")).toEqual({
      ok: true,
      value: { minor: 450, currency: "GBP" },
    });
    // The yen has no smaller coin: 500 yen is 500, not 50,000.
    expect(money.parseMoney("500", "JPY")).toEqual({
      ok: true,
      value: { minor: 500, currency: "JPY" },
    });
    // The dinar has three decimal places.
    expect(money.parseMoney("1.234", "KWD")).toEqual({
      ok: true,
      value: { minor: 1_234, currency: "KWD" },
    });
    // More decimals than the currency has: rounded half to even, once.
    expect(money.parseMoney("1.2345", "KWD")).toEqual({
      ok: true,
      value: { minor: 1_234, currency: "KWD" },
    });
    expect(money.parseMoney("₹1,23,456.78", "INR")).toEqual({
      ok: true,
      value: { minor: 12_345_678, currency: "INR" },
    });
    expect(money.parseMoney("١٢٣", "INR")).toEqual({
      ok: true,
      value: { minor: 12_300, currency: "INR" },
    });
    expect(money.parseMoney("1٫5", "INR")).toEqual({
      ok: true,
      value: { minor: 150, currency: "INR" },
    });
  });

  it("says plainly why an amount could not be read", () => {
    expect(money.parseMoney("", "INR")).toEqual({ ok: false, reason: "empty" });
    expect(money.parseMoney("   ", "INR")).toEqual({
      ok: false,
      reason: "empty",
    });
    expect(money.parseMoney("twelve", "INR")).toEqual({
      ok: false,
      reason: "not-a-number",
    });
    expect(money.parseMoney("12ab34", "INR")).toEqual({
      ok: false,
      reason: "not-a-number",
    });
    expect(money.parseMoney("100", "ZZZ")).toEqual({
      ok: false,
      reason: "unknown-currency",
    });
    expect(money.parseMoney("999999999999999999", "INR")).toEqual({
      ok: false,
      reason: "out-of-range",
    });
  });

  it("prints the symbol only at the moment of display", () => {
    const price = money.money(29_900, "INR");
    expect(money.formatMoney(price, { locale: "en-IN" })).toContain("299");
    expect(money.formatMoney(price, { locale: "en-IN" })).not.toContain(".00");
    expect(
      money.formatMoney(price, { locale: "en-IN", fractions: "always" }),
    ).toContain("299.00");
    expect(
      money.formatMoney(price, { locale: "en-IN", display: "code" }),
    ).toContain("INR");
    expect(
      money.formatMoney(money.money(1_234_500_00, "INR"), {
        locale: "en-IN",
        notation: "compact",
      }).length,
    ).toBeGreaterThan(0);
    expect(money.formatMoneyAmount(price, "en-GB")).toBe("299.00");
    expect(money.formatMoneyAmount(money.money(500, "JPY"), "en-GB")).toBe("500");
  });

  it("stores an integer and a code, and reads them back unchanged", () => {
    const price = money.money(45_000, "INR");
    const row = money.moneyToRow(price);
    expect(row).toEqual({ amount_minor: 45_000, currency: "INR" });
    // Nothing in that row is a decimal, and nothing in it is a symbol.
    expect(Number.isInteger(row.amount_minor)).toBe(true);
    expect(row.currency).toMatch(/^[A-Z]{3}$/);
    expect(money.moneyFromRow(row)).toEqual(price);
  });

  it("adds and compares within one currency, and refuses to mix two", () => {
    const a = money.money(1_000, "INR");
    const b = money.money(250, "INR");
    const pounds = money.money(250, "GBP");

    expect(money.isSameCurrency(a, b)).toBe(true);
    expect(money.isSameCurrency(a, pounds)).toBe(false);
    expect(money.addMoney(a, b).minor).toBe(1_250);
    expect(money.subtractMoney(a, b).minor).toBe(750);
    expect(money.compareMoney(a, b)).toBe(1);
    expect(money.compareMoney(b, a)).toBe(-1);
    expect(money.compareMoney(a, money.money(1_000, "INR"))).toBe(0);
    expect(() => money.addMoney(a, pounds)).toThrow(money.CurrencyMismatchError);
    expect(() => money.compareMoney(a, pounds)).toThrow(
      money.CurrencyMismatchError,
    );
  });

  it("multiplies a price without ever creating a fraction of a paisa", () => {
    const monthly = money.money(29_900, "INR");
    expect(money.scaleMoney(monthly, 3).minor).toBe(89_700);
    expect(money.scaleMoney(monthly, 1, 3).minor).toBe(9_967);
    expect(money.scaleMoney(money.money(101, "INR"), 0.5).minor).toBe(50);
    expect(() => money.scaleMoney(monthly, 1, 0)).toThrow(TypeError);
    expect(() => money.scaleMoney(monthly, Number.NaN)).toThrow(TypeError);
  });

  it("splits money so the parts add up to the whole, exactly", () => {
    expect(money.allocate(1_001, [1, 1, 1])).toEqual([334, 334, 333]);
    expect(money.allocate(660, [1_584, 4_033, 1_933])).toEqual([138, 353, 169]);
    expect(money.allocate(1_510, [1_584, 4_033, 1_933])).toEqual([
      317, 807, 386,
    ]);
    expect(money.allocate(100, [])).toEqual([]);
    // Weights that add up to nothing means "split it evenly", not a crash.
    expect(money.allocate(10, [0, 0])).toEqual([5, 5]);
    expect(money.allocate(-1_001, [1, 1, 1])).toEqual([-334, -334, -333]);
    expect(() => money.allocate(10.5, [1, 1])).toThrow(TypeError);

    const shares = money.allocateMoney(money.money(1_001, "INR"), [1, 1, 1]);
    expect(shares.map((share) => share.minor)).toEqual([334, 334, 333]);
    expect(
      shares.reduce((total, share) => money.addMoney(total, share)).minor,
    ).toBe(1_001);
  });

  it("takes the tax back out of a tax-inclusive price", () => {
    const total = money.money(29_900, "INR");
    const { net, tax } = money.splitTaxInclusive(total);
    expect(money.INDIA_TAX_BASIS_POINTS).toBe(1_800);
    expect(tax.minor).toBe(4_561);
    expect(net.minor).toBe(25_339);
    // The two halves always add back up to the price the person was shown.
    expect(money.addMoney(net, tax)).toEqual(total);
    expect(money.splitTaxInclusive(total, 0).tax.minor).toBe(0);
    expect(() => money.splitTaxInclusive(total, -1)).toThrow(TypeError);
  });

  it("knows how old a rate table is, and when to stop trusting it", () => {
    expect(money.RATE_STALE_AFTER_HOURS).toBe(48);
    expect(money.rateAgeHours(FRESH_RATES, NOW)).toBe(0);
    expect(money.rateAgeHours(STALE_RATES, NOW)).toBe(120);
    expect(money.rateAgeHours({ ...FRESH_RATES, fetchedAt: "nonsense" }, NOW))
      .toBe(Number.POSITIVE_INFINITY);
    expect(money.isRateTableStale(FRESH_RATES, NOW)).toBe(false);
    expect(money.isRateTableStale(STALE_RATES, NOW)).toBe(true);
    // A table stamped in the future is not something to build a price on.
    expect(
      money.isRateTableStale(
        { ...FRESH_RATES, fetchedAt: "2026-09-30T00:00:00.000Z" },
        NOW,
      ),
    ).toBe(true);
  });

  it("works out one currency against another through the base", () => {
    expect(money.rateBetween(FRESH_RATES, "INR", "INR")).toBe(1);
    expect(money.rateBetween(FRESH_RATES, "EUR", "INR")).toBe(90);
    expect(money.rateBetween(FRESH_RATES, "INR", "GBP")).toBeCloseTo(
      0.85 / 90,
      10,
    );
    expect(money.rateBetween(FRESH_RATES, "INR", "ZMW")).toBeNull();
  });

  it("hides the approximate line rather than showing a wrong number", () => {
    const price = money.money(900_000, "INR"); // ₹9,000

    const converted = money.convertApproximate(price, "GBP", FRESH_RATES, NOW);
    expect(converted?.currency).toBe("GBP");
    expect(converted?.minor).toBe(8_500);

    // The one that matters: stale rates give nothing at all.
    expect(money.convertApproximate(price, "GBP", STALE_RATES, NOW)).toBeNull();
    // Nothing to say when the reader is already in the listing's currency.
    expect(money.convertApproximate(price, "INR", FRESH_RATES, NOW)).toBeNull();
    // No rate, and a currency we do not ship: still nothing rather than a guess.
    expect(money.convertApproximate(price, "ZMW", FRESH_RATES, NOW)).toBeNull();
    expect(money.convertApproximate(price, "ZZZ", FRESH_RATES, NOW)).toBeNull();
    // A yen conversion is whole yen, not hundredths of one.
    const yen = money.convertApproximate(price, "JPY", FRESH_RATES, NOW);
    expect(yen?.minor).toBe(16_000);
  });
});

// ---------------------------------------------------------------------------
// units.ts — areas and distances
// ---------------------------------------------------------------------------

describe("units", () => {
  it("offers exactly the four area units and the two distance units", () => {
    expect(units.AREA_UNITS).toEqual(["sqft", "sqm", "acre", "hectare"]);
    expect(units.DISTANCE_UNITS).toEqual(["km", "mi"]);
    expect(units.isAreaUnit("sqft")).toBe(true);
    expect(units.isAreaUnit("bigha")).toBe(false);
    expect(units.isDistanceUnit("mi")).toBe(true);
    expect(units.isDistanceUnit("furlong")).toBe(false);
    expect(units.AREA_UNIT_LABELS.sqft.one).toBe("sq ft");
    expect(units.DISTANCE_UNIT_LABELS.km).toBe("km");
    expect(units.SQUARE_METRES_PER_AREA_UNIT.sqft).toBe(0.09290304);
    expect(units.METRES_PER_DISTANCE_UNIT.mi).toBe(1_609.344);
    expect(units.CENTI_SQM_PER_SQM).toBe(100);
  });

  it("starts each reader on the unit their country uses", () => {
    expect(units.defaultAreaUnit("imperial")).toBe("sqft");
    expect(units.defaultAreaUnit("metric")).toBe("sqm");
    expect(units.defaultAreaUnit("imperial", "land")).toBe("acre");
    expect(units.defaultAreaUnit("metric", "land")).toBe("hectare");
    expect(units.defaultDistanceUnit("imperial")).toBe("mi");
    expect(units.defaultDistanceUnit("metric")).toBe("km");
  });

  it("stores an area once and reads it back in any unit", () => {
    const flat = units.areaFrom(1_200, "sqft");
    expect(flat.centiSqm).toBe(11_148);
    expect(units.areaInSquareMetres(flat)).toBeCloseTo(111.48, 2);
    // The number a person typed comes back as the number they typed.
    expect(Math.round(units.areaTo(flat, "sqft"))).toBe(1_200);
    expect(units.areaTo(flat, "sqm")).toBeCloseTo(111.48, 2);

    expect(units.areaFromSquareMetres(50).centiSqm).toBe(5_000);
    expect(units.area(5_000).centiSqm).toBe(5_000);
    expect(() => units.area(5_000.5)).toThrow(TypeError);
    expect(() => units.areaFrom(Number.NaN, "sqm")).toThrow(TypeError);
  });

  it("converts between all four area units live", () => {
    expect(units.convertArea(1, "acre", "sqft")).toBeCloseTo(43_560, 6);
    expect(units.convertArea(1, "hectare", "sqm")).toBe(10_000);
    expect(units.convertArea(1_200, "sqft", "sqm")).toBeCloseTo(111.4836, 4);
    expect(units.convertArea(10_000, "sqm", "hectare")).toBe(1);
    expect(units.convertArea(2.5, "acre", "hectare")).toBeCloseTo(1.0117, 4);
    expect(units.convertArea(7, "sqm", "sqm")).toBe(7);
    expect(() => units.convertArea(Number.NaN, "sqm", "sqft")).toThrow(TypeError);
  });

  it("stores a distance in whole metres and shows it either way", () => {
    const walk = units.distanceFrom(3.2, "km");
    expect(walk.metres).toBe(3_200);
    expect(units.distanceTo(walk, "km")).toBe(3.2);
    expect(units.distanceTo(walk, "mi")).toBeCloseTo(1.988, 3);
    expect(units.distance(1_609).metres).toBe(1_609);
    expect(units.convertDistance(1, "mi", "km")).toBeCloseTo(1.609344, 6);
    expect(units.convertDistance(5, "km", "km")).toBe(5);
    expect(() => units.distance(10.5)).toThrow(TypeError);
    expect(() => units.distanceFrom(Number.NaN, "km")).toThrow(TypeError);
    expect(() => units.convertDistance(Number.NaN, "km", "mi")).toThrow(TypeError);
  });

  it("warns when a declared area and a drawn one disagree", () => {
    const declared = units.areaFrom(1_000, "sqm");
    expect(units.AREA_MISMATCH_THRESHOLD).toBe(0.1);
    expect(units.areaMismatchRatio(declared, units.areaFrom(1_050, "sqm")))
      .toBeCloseTo(0.05, 4);
    expect(units.isAreaMismatch(declared, units.areaFrom(1_050, "sqm"))).toBe(
      false,
    );
    expect(units.isAreaMismatch(declared, units.areaFrom(1_200, "sqm"))).toBe(
      true,
    );
    expect(units.areaMismatchRatio(units.area(0), units.area(0))).toBe(0);
    expect(units.areaMismatchRatio(units.area(0), units.area(5))).toBe(1);
  });

  it("computes a price per unit, and refuses to print one for no area", () => {
    const total = money.money(500_000_000, "INR"); // ₹50,00,000
    const plot = units.areaFrom(1_000, "sqft");
    const perFoot = units.pricePerAreaUnit(total, plot, "sqft");
    expect(perFoot?.currency).toBe("INR");
    // Within a fiftieth of a percent: an area is stored to the nearest
    // hundredth of a square metre, so a thousand square feet is a thousand
    // square feet to four figures, not to twelve.
    expect(Math.abs((perFoot?.minor ?? 0) - 500_000)).toBeLessThanOrEqual(100);
    expect(units.pricePerAreaUnit(total, units.area(0), "sqft")).toBeNull();
  });
});

// ---------------------------------------------------------------------------
// address.ts — a different form in every country
// ---------------------------------------------------------------------------

describe("address", () => {
  it("names the parts the way each country names them", () => {
    expect(address.regionLabelFor("IN")).toBe("State");
    expect(address.regionLabelFor("CA")).toBe("Province or territory");
    expect(address.regionLabelFor("GB")).toBe("County");
    expect(address.regionLabelFor("JP")).toBe("Prefecture");
    // A country we have no row for gets a neutral shape, never India's.
    expect(address.regionLabelFor("ZZ")).toBe("Region");
    expect(address.postcodeLabelFor("IN")).toBe("PIN code");
    expect(address.postcodeLabelFor("US")).toBe("ZIP code");
    expect(address.postcodeLabelFor("BR")).toBe("CEP");
    expect(address.postcodeLabelFor("AE")).toBeNull();
    expect(address.ADDRESS_FIELD_NAMES).toContain("postcode");
  });

  it("drops the postcode entirely where a country has none", () => {
    expect(address.hasPostcode("IN")).toBe(true);
    expect(address.hasPostcode("AE")).toBe(false);
    expect(address.hasPostcode("HK")).toBe(false);

    const dubai = address.addressShapeFor("AE");
    expect(dubai.fields.some((field) => field.name === "postcode")).toBe(false);
    expect(dubai.regionLabel).toBe("Emirate");

    const singapore = address.addressShapeFor("SG");
    expect(singapore.fields.some((field) => field.name === "region")).toBe(false);
  });

  it("builds the form from the country, not from India", () => {
    const india = address.addressShapeFor("IN");
    const postcode = india.fields.find((field) => field.name === "postcode");
    expect(postcode?.required).toBe(true);
    expect(postcode?.pattern).toBe("^[1-9][0-9]{5}$");
    expect(india.fields.find((field) => field.name === "region")?.required).toBe(
      true,
    );

    const neutral = address.addressShapeFor("ZZ");
    expect(neutral.postcodeLabel).toBe("Postcode");
    expect(
      neutral.fields.find((field) => field.name === "postcode")?.required,
    ).toBe(false);
    expect(neutral.fields.find((field) => field.name === "region")?.required).toBe(
      false,
    );
    // Every field carries the browser's own autofill hint.
    expect(india.fields.every((field) => field.autoComplete.length > 0)).toBe(
      true,
    );
  });

  it("tidies a postcode the way that country writes it", () => {
    expect(address.normalisePostcode(" 411001 ", "IN")).toBe("411001");
    expect(address.normalisePostcode("sw1a1aa", "GB")).toBe("SW1A 1AA");
    expect(address.normalisePostcode("k1a0b1", "CA")).toBe("K1A 0B1");
    expect(address.normalisePostcode("1234ab", "NL")).toBe("1234 AB");
    expect(address.normalisePostcode("४११००१", "IN")).toBe("411001");
  });

  it("checks an address against its own country's shape", () => {
    const pune = address.validateAddress({
      country: "IN",
      line1: "12 MG Road",
      city: "Pune",
      region: "Maharashtra",
      postcode: "411001",
    });
    expect(pune.ok).toBe(true);

    const badPin = address.validateAddress({
      country: "IN",
      line1: "12 MG Road",
      city: "Pune",
      region: "Maharashtra",
      postcode: "0411",
    });
    expect(badPin.ok).toBe(false);
    if (!badPin.ok) expect(badPin.errors.postcode).toBeTruthy();

    // The same "wrong" postcode is simply not asked for in Dubai.
    const dubai = address.validateAddress({
      country: "AE",
      line1: "Sheikh Zayed Road",
      city: "Dubai",
      region: "Dubai",
    });
    expect(dubai.ok).toBe(true);

    // A missing city is a missing city, in every country.
    const noCity = address.validateAddress({ country: "FR", line1: "1 Rue" });
    expect(noCity.ok).toBe(false);
    if (!noCity.ok) expect(noCity.errors.city).toBeTruthy();

    const british = address.validateAddress({
      country: "GB",
      line1: "10 Downing Street",
      city: "London",
      postcode: "sw1a2aa",
    });
    expect(british.ok).toBe(true);
    if (british.ok) expect(british.value.postcode).toBe("SW1A 2AA");

    expect(
      address.addressSchemaFor("IN").safeParse({
        line1: "12 MG Road",
        city: "Pune",
        region: "Maharashtra",
        postcode: "411001",
      }).success,
    ).toBe(true);
  });

  it("writes an address out in that country's own order", () => {
    expect(
      address.formatAddressLines({
        country: "IN",
        line1: "12 MG Road",
        locality: "Koregaon Park",
        city: "Pune",
        region: "Maharashtra",
        postcode: "411001",
      }),
    ).toEqual([
      "12 MG Road",
      "Koregaon Park",
      "Pune, Maharashtra 411001",
      "India",
    ]);

    // Germany puts the postcode in front of the town.
    expect(
      address.formatAddressLines(
        { country: "DE", line1: "Torstraße 1", city: "Berlin", postcode: "10115" },
        { locale: "en-GB" },
      ),
    ).toEqual(["Torstraße 1", "10115 Berlin", "Germany"]);

    // Britain gives the postcode a line of its own.
    expect(
      address.formatAddressLines(
        {
          country: "GB",
          line1: "10 Downing Street",
          city: "London",
          postcode: "SW1A 2AA",
        },
        { locale: "en-GB", includeCountry: false },
      ),
    ).toEqual(["10 Downing Street", "London", "SW1A 2AA"]);

    expect(
      address.formatAddressOneLine(
        { country: "AE", line1: "Sheikh Zayed Road", city: "Dubai", region: "Dubai" },
        { includeCountry: false },
      ),
    ).toBe("Sheikh Zayed Road, Dubai, Dubai");

    expect(address.countryName("IN", "en-GB")).toBe("India");
    expect(address.countryName("ZZ", "en-GB")).toBe("ZZ");
  });
});

// ---------------------------------------------------------------------------
// phone.ts — one stored shape, no country's rules
// ---------------------------------------------------------------------------

describe("phone", () => {
  it("knows the one stored shape", () => {
    expect(phone.isE164("+919876543210")).toBe(true);
    expect(phone.isE164("+44 20 7946 0958")).toBe(false);
    expect(phone.isE164("09876543210")).toBe(false);
    expect(phone.isE164(9_876_543_210)).toBe(false);
    expect(phone.E164_PATTERN.test("+14155552671")).toBe(true);
    expect(phone.E164_MAX_DIGITS).toBe(15);
    expect(phone.E164_MIN_DIGITS).toBe(7);
  });

  it("looks up a calling code, and reads one back off a stored number", () => {
    expect(phone.callingCodeFor("IN")).toBe("91");
    expect(phone.callingCodeFor("gb")).toBe("44");
    expect(phone.callingCodeFor("ZZ")).toBeNull();
    expect(phone.callingCodeFor("nonsense")).toBeNull();
    expect(phone.callingCodeFromE164("+919876543210")).toBe("91");
    expect(phone.callingCodeFromE164("+14155552671")).toBe("1");
    expect(phone.callingCodeFromE164("+35312345678")).toBe("353");
    expect(phone.callingCodeFromE164("not a number")).toBeNull();
  });

  it("turns what a person types into the stored form", () => {
    expect(phone.toE164("98765 43210", { defaultCountry: "IN" })).toEqual({
      ok: true,
      value: "+919876543210",
    });
    expect(phone.toE164("+91 98765-43210")).toEqual({
      ok: true,
      value: "+919876543210",
    });
    expect(phone.toE164("0091 98765 43210")).toEqual({
      ok: true,
      value: "+919876543210",
    });
    expect(phone.toE164("(020) 7946 0958", { defaultCountry: "GB" })).toEqual({
      ok: true,
      value: "+442079460958",
    });
    expect(phone.toE164("०९८७६५४३२१०", { defaultCountry: "IN" })).toEqual({
      ok: true,
      value: "+919876543210",
    });
    // Italy keeps its leading zero; almost nowhere else does.
    expect(phone.toE164("06 1234 5678", { defaultCountry: "IT" })).toEqual({
      ok: true,
      value: "+390612345678",
    });
  });

  it("is never validated against one country's rules", () => {
    // Eight digits in Norway, ten in India, eleven in Germany: all fine.
    expect(phone.toE164("+47 21 49 30 00")).toEqual({
      ok: true,
      value: "+4721493000",
    });
    expect(phone.toE164("+49 30 12345678")).toEqual({
      ok: true,
      value: "+493012345678",
    });
    expect(phone.toE164("+1 415 555 2671")).toEqual({
      ok: true,
      value: "+14155552671",
    });
    // The only length rule is E.164's own, and it is the same for everybody.
    expect(phone.toE164("+1234")).toEqual({ ok: false, reason: "too-short" });
    expect(phone.toE164("+1234567890123456")).toEqual({
      ok: false,
      reason: "too-long",
    });
  });

  it("says plainly why a number could not be stored", () => {
    expect(phone.toE164("")).toEqual({ ok: false, reason: "empty" });
    expect(phone.toE164("ring me")).toEqual({ ok: false, reason: "not-a-number" });
    expect(phone.toE164("9876543210")).toEqual({
      ok: false,
      reason: "unknown-country",
    });
    expect(phone.toE164("9876543210", { defaultCountry: "ZZ" })).toEqual({
      ok: false,
      reason: "unknown-country",
    });
    expect(phone.toE164("+0123456789")).toEqual({
      ok: false,
      reason: "not-a-number",
    });
  });

  it("groups the digits for reading without touching what is stored", () => {
    expect(phone.formatPhoneForDisplay("+919876543210")).toBe("+91 98765 43210");
    expect(phone.formatPhoneForDisplay("+14155552671")).toBe("+1 415 555 2671");
    expect(phone.formatPhoneForDisplay("+4721493000")).toBe("+47 2149 3000");
    // Anything that is not a stored number is handed straight back.
    expect(phone.formatPhoneForDisplay("call me")).toBe("call me");
  });
});

// ---------------------------------------------------------------------------
// format.ts — the last step, for one reader
// ---------------------------------------------------------------------------

describe("format", () => {
  it("reads a moment from anything that can stand for one", () => {
    expect(format.toDate(NOW)).toEqual(NOW);
    expect(format.toDate("2026-09-08T12:00:00.000Z")?.getTime()).toBe(
      NOW.getTime(),
    );
    expect(format.toDate(NOW.getTime())?.getTime()).toBe(NOW.getTime());
    expect(format.toDate("not a date")).toBeNull();
  });

  it("groups numbers the way the reader's country groups them", () => {
    // India groups in lakhs; Britain does not.
    expect(format.formatNumber(1_23_456, { locale: "en-IN" })).toBe("1,23,456");
    expect(format.formatNumber(123_456, { locale: "en-GB" })).toBe("123,456");
    expect(
      format.formatNumber(1.239, { locale: "en-GB", maximumFractionDigits: 2 }),
    ).toBe("1.24");
    expect(format.formatPercent(0.18, { locale: "en-GB" })).toBe("18%");
  });

  it("writes an area in one unit and in both", () => {
    const flat = units.areaFrom(1_200, "sqft");
    expect(format.formatArea(flat, "sqft", { locale: "en-IN" })).toBe(
      "1,200 sq ft",
    );
    expect(format.formatArea(flat, "sqm", { locale: "en-GB" })).toBe("111 sq m");
    expect(
      format.formatArea(units.areaFrom(1, "acre"), "acre", { locale: "en-GB" }),
    ).toBe("1 acre");
    expect(
      format.formatArea(units.areaFrom(2.5, "acre"), "acre", { locale: "en-GB" }),
    ).toBe("2.5 acres");
    expect(format.formatAreaBoth(flat, { locale: "en-IN" })).toBe(
      "1,200 sq ft · 111 sq m",
    );
    expect(format.formatAreaBoth(flat, { imperialFirst: false })).toMatch(
      /^111 sq m/,
    );
  });

  it("writes a distance in the reader's own unit", () => {
    const walk = units.distanceFrom(3.2, "km");
    expect(format.formatDistance(walk, "km", { locale: "en-GB" })).toBe("3.2 km");
    expect(format.formatDistance(walk, "mi", { locale: "en-GB" })).toBe("2 mi");
  });

  it("writes dates and times in the reader's own zone", () => {
    const options = { locale: "en-GB", timeZone: "Asia/Kolkata" };
    // "Sep" or "Sept" depending on the date tables the platform ships; both
    // are correct, so the test does not pin the spelling.
    expect(format.formatDate(NOW, options)).toMatch(/^8 Sept? 2026$/);
    expect(format.formatDate(NOW, { ...options, style: "dayMonth" })).toMatch(
      /^8 Sept?$/,
    );
    expect(format.formatDate(NOW, { ...options, style: "long" })).toContain(
      "September",
    );
    expect(format.formatDate("not a date")).toBe("");
    // Some readers see a 24-hour clock and some a 12-hour one; both are right.
    expect(format.formatTimeOfDay(NOW, options)).toMatch(/(^|\D)(5|17):30/);
    expect(format.formatTimeOfDay("not a date")).toBe("");
    // The same instant, an hour and a half earlier in London.
    expect(
      format.formatTimeOfDay(NOW, { ...options, timeZone: "Europe/London" }),
    ).toMatch(/(^|\D)(1|13):00/);
    expect(format.formatDateTime(NOW, options)).toMatch(/8 Sept? 2026/);
    expect(
      format.formatDateTime(NOW, { ...options, withZoneName: true }).length,
    ).toBeGreaterThan(format.formatDateTime(NOW, options).length);
    expect(format.formatDateTime("not a date")).toBe("");
  });

  it("says how long ago something happened", () => {
    const threeDaysBefore = new Date("2026-09-05T12:00:00.000Z");
    expect(format.formatRelativeTime(threeDaysBefore, NOW, { locale: "en-GB" }))
      .toBe("3 days ago");
    const inTwoHours = new Date("2026-09-08T14:00:00.000Z");
    expect(format.formatRelativeTime(inTwoHours, NOW, { locale: "en-GB" })).toBe(
      "in 2 hours",
    );
    expect(format.formatRelativeTime(NOW, NOW)).toBe("just now");
    expect(format.formatRelativeTime("not a date", NOW)).toBe("");
  });

  it("counts down without reading the clock itself", () => {
    const later = new Date("2026-09-10T16:30:00.000Z");
    expect(format.timeRemaining(later, NOW)).toEqual({
      days: 2,
      hours: 4,
      minutes: 30,
      ended: false,
    });
    expect(format.formatTimeRemaining(later, NOW)).toBe("2d 4h left");
    expect(
      format.formatTimeRemaining(new Date("2026-09-08T14:30:00.000Z"), NOW),
    ).toBe("2h 30m left");
    expect(
      format.formatTimeRemaining(new Date("2026-09-08T12:30:00.000Z"), NOW),
    ).toBe("30m left");
    const past = new Date("2026-09-01T00:00:00.000Z");
    expect(format.timeRemaining(past, NOW).ended).toBe(true);
    expect(format.formatTimeRemaining(past, NOW)).toBe("Ended");
    expect(format.timeRemaining("not a date", NOW).ended).toBe(true);
  });

  it("states a Spotlight cycle in Indian time and in the reader's", () => {
    const start = new Date("2026-09-07T18:30:00.000Z"); // midnight in India
    const end = new Date("2026-09-14T18:29:00.000Z");

    const london = format.formatCycleWindow(start, end, {
      locale: "en-GB",
      timeZone: "Europe/London",
    });
    expect(london.indian).toMatch(/8 Sept? 2026/);
    expect(london.reader).not.toBeNull();
    expect(london.reader).not.toBe(london.indian);
    expect(london.reader).toMatch(/7 Sept? 2026/);

    // A reader already on Indian time is told once, not twice.
    const pune = format.formatCycleWindow(start, end, {
      locale: "en-IN",
      timeZone: "Asia/Kolkata",
    });
    expect(pune.reader).toBeNull();
    // Colombo keeps the same clock reading, so it needs no second line either.
    expect(
      format.formatCycleWindow(start, end, { timeZone: "Asia/Colombo" }).reader,
    ).toBeNull();
    expect(format.formatCycleWindow("not a date", end).indian).toBe("");
  });

  it("writes a pay range, or says plainly that there is not one", () => {
    const low = money.money(1_500_000, "INR");
    const high = money.money(2_200_000, "INR");
    expect(format.formatMoneyRange(low, high, { locale: "en-IN" })).toContain(
      "–",
    );
    expect(format.formatMoneyRange(low, low, { locale: "en-IN" })).not.toContain(
      "–",
    );
    expect(format.formatMoneyRange(low, null, { locale: "en-IN" })).toMatch(
      /^From /,
    );
    expect(format.formatMoneyRange(null, high, { locale: "en-IN" })).toMatch(
      /^Up to /,
    );
    expect(format.formatMoneyRange(null, null)).toBe("Not disclosed");
    expect(
      format.formatPayRange(low, high, "month", { locale: "en-IN" }),
    ).toMatch(/a month$/);
    expect(format.formatPayRange(null, null, "year")).toBe("Not disclosed");
  });

  it("shows the listing's own currency first, and the reader's only if we trust it", () => {
    const price = money.money(900_000, "INR"); // ₹9,000

    const fresh = format.formatListingPrice(price, {
      locale: "en-GB",
      readerCurrency: "GBP",
      rates: FRESH_RATES,
      now: NOW,
    });
    expect(fresh.primary).toContain("9,000");
    expect(fresh.approximate).toContain("85");
    expect(fresh.approximate?.startsWith("≈")).toBe(true);
    expect(fresh.approximateNote).toContain("Approximate");
    expect(fresh.approximateNote).toContain("INR");

    // Stale rates: the price stays, the approximate line disappears.
    const stale = format.formatListingPrice(price, {
      locale: "en-GB",
      readerCurrency: "GBP",
      rates: STALE_RATES,
      now: NOW,
    });
    expect(stale.primary).toBe(fresh.primary);
    expect(stale.approximate).toBeNull();
    expect(stale.approximateNote).toBeNull();

    // No reader currency, no rates, or no moment to judge them by: no line.
    expect(format.formatListingPrice(price).approximate).toBeNull();
    expect(
      format.formatListingPrice(price, {
        readerCurrency: "GBP",
        rates: FRESH_RATES,
      }).approximate,
    ).toBeNull();
    // An unusually tight staleness rule can be asked for, and is obeyed.
    expect(
      format.formatListingPrice(price, {
        readerCurrency: "GBP",
        rates: { ...FRESH_RATES, fetchedAt: "2026-09-08T09:00:00.000Z" },
        now: NOW,
        maxAgeHours: 1,
      }).approximate,
    ).toBeNull();
  });
});

// ---------------------------------------------------------------------------
// The guard: every function in these six files is named above
// ---------------------------------------------------------------------------

describe("coverage", () => {
  const thisFile = readFileSync(
    join(dirname(fileURLToPath(import.meta.url)), "format.spec.ts"),
    "utf8",
  );

  const modules = { address, format, locale, money, phone, units };

  for (const [name, loaded] of Object.entries(modules)) {
    it(`names every function ${name}.ts hands out`, () => {
      const functions = Object.entries(loaded)
        .filter(([, value]) => typeof value === "function")
        .map(([exported]) => exported);

      expect(functions.length).toBeGreaterThan(0);
      const missing = functions.filter(
        (exported) => !thisFile.includes(`${name}.${exported}`),
      );
      expect(missing).toEqual([]);
    });
  }
});
