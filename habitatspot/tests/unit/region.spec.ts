import { describe, expect, it } from "vitest";

import { currencyFor, unitsFor } from "@/lib/region";
import { saveRegionToAccount } from "@/features/region/account";
import { REGION_ACCOUNT_PENDING, REGION_PROBLEMS } from "@/features/region/copy";
import { COUNTRY_NAMES, CURRENCY_NAMES } from "@/features/region/catalogue";
import {
  REGION_PAUSED_CONFIG_KEY,
  isCountryPaused,
  parsePausedCountries,
  pausedNotice,
} from "@/features/region/availability";
import {
  REGION_CHOSEN_COOKIE,
  REGION_SETTING_COOKIES,
  readCookie,
  regionCookiesFrom,
} from "@/features/region/cookies";
import {
  COUNTRY_OPTIONS,
  CURRENCY_OPTIONS,
  DEFAULT_REGION_SETTINGS,
  LANGUAGE_OPTIONS,
  UNIT_OPTIONS,
  countryName,
  defaultsForCountry,
  isOfferedCountry,
  isOfferedCurrency,
  isOfferedLanguage,
  readRegionSettings,
  resolveRegionSettings,
  sameRegionSettings,
} from "@/features/region/settings";

/**
 * The locale engine behind the region sheet.
 *
 * Plain English: these tests are the acceptance checks for ticket HS-018,
 * written as code. Each block below is one promise the sheet makes, and it
 * fails the build the day the promise stops being true.
 */

describe("the ladder: chosen, then last saved, then the guess, then India", () => {
  it("fills every box from the guessed country when nothing was saved", () => {
    const settings = resolveRegionSettings({ detectedCountry: "DE" });
    expect(settings).toEqual({
      country: "DE",
      currency: "EUR",
      units: "metric",
      language: "en",
    });
  });

  it("never lets a later guess overwrite what somebody chose", () => {
    // Somebody in Germany who has deliberately asked for India and rupees.
    const settings = resolveRegionSettings({
      saved: { country: "IN", currency: "INR", units: "imperial" },
      detectedCountry: "DE",
    });
    expect(settings.country).toBe("IN");
    expect(settings.currency).toBe("INR");
    expect(settings.units).toBe("imperial");
  });

  it("keeps a chosen currency even when the country moves under it", () => {
    const settings = resolveRegionSettings({
      saved: { country: "FR", currency: "INR" },
      detectedCountry: "FR",
    });
    expect(settings.country).toBe("FR");
    expect(settings.currency).toBe("INR");
  });

  it("falls back to the last saved values when the lookup tells us nothing", () => {
    const settings = resolveRegionSettings({
      saved: { country: "GB", currency: "GBP", units: "imperial" },
      detectedCountry: null,
    });
    expect(settings.country).toBe("GB");
    expect(settings.currency).toBe("GBP");
  });

  it("falls back to India, rupees and square feet when there is nothing at all", () => {
    expect(resolveRegionSettings()).toEqual(DEFAULT_REGION_SETTINGS);
    expect(DEFAULT_REGION_SETTINGS).toEqual({
      country: "IN",
      currency: "INR",
      units: "imperial",
      language: "en",
    });
  });

  it("throws away a value somebody edited by hand rather than showing it", () => {
    const settings = resolveRegionSettings({
      saved: {
        country: "ZZ",
        currency: "BTC",
        units: "furlongs" as never,
        language: "kl",
      },
      detectedCountry: "SG",
    });
    // Every bad field is treated as missing, and the good ones behind it win.
    expect(settings).toEqual({
      country: "SG",
      currency: "SGD",
      units: "metric",
      language: "en",
    });
  });

  it("refuses the codes a network sends for 'we do not know'", () => {
    expect(resolveRegionSettings({ detectedCountry: "XX" }).country).toBe("IN");
    expect(resolveRegionSettings({ detectedCountry: "T1" }).country).toBe("IN");
  });
});

describe("what the country decides on its own", () => {
  it("moves the currency and the units with the country", () => {
    expect(defaultsForCountry("DE")).toEqual({ currency: "EUR", units: "metric" });
    expect(defaultsForCountry("GB")).toEqual({ currency: "GBP", units: "imperial" });
    expect(defaultsForCountry("IN")).toEqual({ currency: "INR", units: "imperial" });
  });

  it("gives the Indian answer for a country it has never heard of", () => {
    expect(defaultsForCountry("ZZ")).toEqual({ currency: "INR", units: "imperial" });
  });

  it("agrees with the lookup table the whole site shares", () => {
    for (const code of Object.keys(COUNTRY_NAMES)) {
      expect(defaultsForCountry(code)).toEqual({
        currency: currencyFor(code),
        units: unitsFor(code),
      });
    }
  });
});

describe("the lists the sheet offers", () => {
  it("offers a name for every country, and a currency for every one of them", () => {
    expect(COUNTRY_OPTIONS.length).toBe(Object.keys(COUNTRY_NAMES).length);
    for (const option of COUNTRY_OPTIONS) {
      expect(option.label.length).toBeGreaterThan(1);
      expect(CURRENCY_NAMES[currencyFor(option.value)]).toBeDefined();
    }
  });

  it("lists the countries in reading order, not code order", () => {
    const labels = COUNTRY_OPTIONS.map((option) => option.label);
    expect(labels).toEqual([...labels].sort((a, b) => a.localeCompare(b, "en")));
  });

  it("writes a currency as its name and its code", () => {
    const rupee = CURRENCY_OPTIONS.find((option) => option.value === "INR");
    expect(rupee?.label).toBe("Indian Rupee (INR)");
  });

  it("offers both measurement systems and no others", () => {
    expect(UNIT_OPTIONS.map((option) => option.value)).toEqual(["imperial", "metric"]);
  });

  it("offers English, says it is ready, and offers nothing else today", () => {
    expect(LANGUAGE_OPTIONS).toEqual([{ value: "en", label: "English", ready: true }]);
    expect(isOfferedLanguage("en")).toBe(true);
    expect(isOfferedLanguage("fr")).toBe(false);
  });

  it("knows what it does and does not offer", () => {
    expect(isOfferedCountry("in")).toBe(true);
    expect(isOfferedCountry("ZZ")).toBe(false);
    expect(isOfferedCurrency("inr")).toBe(true);
    expect(isOfferedCurrency("BTC")).toBe(false);
  });

  it("names a country the way a person would say it", () => {
    expect(countryName("IN")).toBe("India");
    expect(countryName("zz")).toBe("ZZ");
  });
});

describe("reading what a stranger sent", () => {
  it("keeps the fields that pass and drops the ones that do not", () => {
    const sent: Record<string, string> = {
      country: "gb",
      currency: "nonsense",
      units: "metric",
      language: "en",
    };
    expect(readRegionSettings((name) => sent[name])).toEqual({
      country: "GB",
      units: "metric",
      language: "en",
    });
  });

  it("compares two sets of settings field by field", () => {
    const one = resolveRegionSettings({ detectedCountry: "IN" });
    expect(sameRegionSettings(one, { ...one })).toBe(true);
    expect(sameRegionSettings(one, { ...one, currency: "USD" })).toBe(false);
  });
});

describe("the cookies the choice is kept in", () => {
  const jar = [
    `${REGION_SETTING_COOKIES.country}=GB`,
    `${REGION_SETTING_COOKIES.currency}=GBP`,
    `${REGION_SETTING_COOKIES.units}=imperial`,
    `${REGION_SETTING_COOKIES.language}=en`,
    `${REGION_CHOSEN_COOKIE}=2026-09-08`,
  ].join("; ");

  it("finds one cookie among many, and misses the ones that are not there", () => {
    expect(readCookie(jar, REGION_SETTING_COOKIES.country)).toBe("GB");
    expect(readCookie(jar, "hs_not_a_cookie")).toBeUndefined();
    expect(readCookie("", REGION_SETTING_COOKIES.country)).toBeUndefined();
  });

  it("does not mistake one cookie name for the start of another", () => {
    expect(readCookie("hs_countryside=NO; hs_country=IN", REGION_SETTING_COOKIES.country)).toBe(
      "IN",
    );
  });

  it("tells a choice apart from a guess", () => {
    expect(regionCookiesFrom(jar).chosenByHand).toBe(true);
    expect(regionCookiesFrom(`${REGION_SETTING_COOKIES.country}=GB`).chosenByHand).toBe(false);
  });

  it("reads the whole set back out again", () => {
    expect(regionCookiesFrom(jar).saved).toEqual({
      country: "GB",
      currency: "GBP",
      units: "imperial",
      language: "en",
    });
  });

  it("keeps the privacy-rules cookie out of the sheet's hands", () => {
    // Which consent rules apply is a fact about where somebody is, not about
    // which country they are shopping in, so the sheet must never write it.
    expect(Object.values(REGION_SETTING_COOKIES)).not.toContain("hs_region_class");
  });
});

describe("a country the founder has switched off", () => {
  it("is read from one setting name, not from a deployment", () => {
    expect(REGION_PAUSED_CONFIG_KEY).toBe("region.paused_countries");
  });

  it("keeps the real codes and throws the rest away", () => {
    expect(parsePausedCountries(["pk", "PK", "ZZZ", 7, null, "T1"])).toEqual(["PK"]);
  });

  it("treats a shape it did not expect as 'everywhere is open'", () => {
    expect(parsePausedCountries(undefined)).toEqual([]);
    expect(parsePausedCountries("PK")).toEqual([]);
    expect(parsePausedCountries({ countries: ["PK"] })).toEqual([]);
  });

  it("only closes the countries actually named", () => {
    expect(isCountryPaused(["PK"], "pk")).toBe(true);
    expect(isCountryPaused(["PK"], "IN")).toBe(false);
    expect(isCountryPaused([], "IN")).toBe(false);
  });

  it("names the country, promises no date, and does not slam a door", () => {
    const notice = pausedNotice("PK");
    expect(notice.title).toContain("Pakistan");
    expect(notice.body).toContain("Pakistan");
    expect(notice.body).toMatch(/nothing you could pay for/i);
    // No invented date and no countdown: the honest version says "when it
    // opens", because nobody can promise a day.
    expect(notice.body).not.toMatch(/\b(20\d\d|next month|soon)\b/i);
  });
});

describe("keeping the choice: the device today, the account at the 80 % checkpoint", () => {
  const settings = { country: "IN", currency: "INR", units: "imperial", language: "en" } as const;

  it("has no account to write to when nobody is signed in", async () => {
    // Signed out, the device cookie is the whole store, and the form says so
    // in as many words. Nothing is lost and nothing is claimed.
    await expect(saveRegionToAccount(null, settings)).resolves.toEqual({
      ok: false,
      reason: "signed-out",
    });
  });

  it("never claims to have saved to an account it cannot write to yet", async () => {
    // The one thing a stub must not do is answer "saved". This is how somebody
    // loses a setting on a second device and never finds out.
    const answer = await saveRegionToAccount("account-1", settings);
    expect(answer).toEqual({ ok: false, reason: "not-built-yet" });
    expect(answer.ok).toBe(false);
  });

  it("refuses a half-filled set rather than storing one", async () => {
    await expect(
      saveRegionToAccount("account-1", { ...settings, currency: "" }),
    ).resolves.toEqual({ ok: false, reason: "could-not-save" });
  });

  it("tells somebody signed in the truth about where this is kept", () => {
    // Named rather than quoted, so the founder can reword it without a test
    // failing; what is checked is that it promises the device and not more.
    expect(REGION_ACCOUNT_PENDING).toMatch(/on this device/i);
    expect(REGION_ACCOUNT_PENDING).not.toMatch(/saved to your account(?! as well)/i);
  });

  it("says what went wrong without blaming the person, and never loses the boxes", () => {
    for (const message of Object.values(REGION_PROBLEMS)) {
      expect(message.length).toBeGreaterThan(20);
      expect(message).not.toMatch(/(invalid|error|failed|you must|illegal)/i);
    }
    expect(REGION_PROBLEMS["too-many"]).toMatch(/nothing has been lost/i);
    expect(REGION_PROBLEMS["could-not-save"]).toMatch(/still on screen/i);
  });
});
