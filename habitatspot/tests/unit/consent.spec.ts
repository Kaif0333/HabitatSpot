import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { describe, expect, it, vi } from "vitest";

import {
  ANALYTICS_EVENTS,
  ANALYTICS_EVENT_NAMES,
  NEVER_RECORDED,
  forbiddenPropertiesIn,
  isAnalyticsEventName,
  type AnalyticsEvent,
} from "@/lib/analytics/catalogue";
import {
  CONSENT_ACTIONS,
  CONSENT_ACTION_STYLE,
  consentWording,
} from "@/features/consent/copy";
import {
  CONSENT_COOKIE_DAYS,
  CONSENT_GATED_FEATURES,
  CONSENT_VERSION,
  EVERYTHING_CHOSEN,
  NOTHING_CHOSEN,
  decideConsent,
  featuresAllowedBy,
  formatConsentCookie,
  parseConsentCookie,
  readGlobalPrivacyControl,
  type ConsentInput,
} from "@/features/consent/policy";
import {
  CONSENT_CATEGORIES,
  STORAGE_KEYS,
  storageKeysIn,
} from "@/features/consent/storage";

/**
 * The consent rules, proved.
 *
 * Plain English: every line in the privacy spec that says "we do X for
 * visitors in Y" is a test below. Some of them are the kind of promise that
 * costs a company a fine when it turns out to be only a promise — an
 * anonymous visitor being tracked, an analytics call slipping through before
 * anybody agreed — so they are checked here rather than hoped for.
 */

const SIGNED_IN_NEW_VISITOR: ConsentInput = {
  regionClass: "other",
  signedIn: true,
  globalPrivacyControl: false,
  record: null,
};

describe("region behaviour (spec §4.6)", () => {
  it("asks Europe and the UK first, and counts nothing until they answer", () => {
    for (const regionClass of ["eu", "uk"] as const) {
      const decision = decideConsent({ ...SIGNED_IN_NEW_VISITOR, regionClass });

      expect(decision.surface).toBe("ask");
      expect(decision.choices.analytics).toBe(false);
      expect(decision.reason).toBe("first-answer");
    }
  });

  it("gives the United States a short notice and an opt-out", () => {
    const decision = decideConsent({ ...SIGNED_IN_NEW_VISITOR, regionClass: "us" });

    expect(decision.surface).toBe("notice");
    expect(decision.choices.analytics).toBe(true);
  });

  it("gives everywhere else the same short notice", () => {
    const decision = decideConsent({ ...SIGNED_IN_NEW_VISITOR, regionClass: "other" });

    expect(decision.surface).toBe("notice");
    expect(decision.choices.analytics).toBe(true);
  });

  it("treats the browser's do-not-sell-or-share signal as a refusal, everywhere", () => {
    for (const regionClass of ["eu", "uk", "us", "other"] as const) {
      const decision = decideConsent({
        ...SIGNED_IN_NEW_VISITOR,
        regionClass,
        globalPrivacyControl: true,
      });

      expect(decision.choices.analytics).toBe(false);
      expect(decision.browserSignalHonoured).toBe(true);
    }
  });

  it("reads that signal only when the browser actually sent it", () => {
    expect(readGlobalPrivacyControl("1")).toBe(true);
    expect(readGlobalPrivacyControl("0")).toBe(false);
    expect(readGlobalPrivacyControl(null)).toBe(false);
    expect(readGlobalPrivacyControl("yes")).toBe(false);
  });

  it("never asks twice once somebody has answered this wording", () => {
    const decision = decideConsent({
      ...SIGNED_IN_NEW_VISITOR,
      regionClass: "eu",
      record: {
        version: CONSENT_VERSION,
        choices: { analytics: true },
        decidedAt: new Date().toISOString(),
      },
    });

    expect(decision.surface).toBe("none");
    expect(decision.choices.analytics).toBe(true);
  });

  it("asks Europe again when the wording changes, and counts nothing meanwhile", () => {
    const decision = decideConsent({
      ...SIGNED_IN_NEW_VISITOR,
      regionClass: "eu",
      record: {
        version: "2020-01-01",
        choices: { analytics: true },
        decidedAt: new Date().toISOString(),
      },
    });

    expect(decision.surface).toBe("ask");
    expect(decision.reason).toBe("wording-changed");
    expect(decision.choices.analytics).toBe(false);
  });

  it("keeps an earlier answer in the opt-out regions when the wording changes", () => {
    const decision = decideConsent({
      ...SIGNED_IN_NEW_VISITOR,
      regionClass: "us",
      record: {
        version: "2020-01-01",
        choices: { analytics: false },
        decidedAt: new Date().toISOString(),
      },
    });

    expect(decision.reason).toBe("wording-changed");
    expect(decision.choices.analytics).toBe(false);
  });
});

describe("an anonymous visitor", () => {
  it("sees no banner in any region, and nothing may be stored for them", () => {
    for (const regionClass of ["eu", "uk", "us", "other"] as const) {
      const decision = decideConsent({
        regionClass,
        signedIn: false,
        globalPrivacyControl: false,
        record: null,
      });

      expect(decision.surface).toBe("none");
      expect(decision.mayStoreChoice).toBe(false);
      expect(decision.choices.analytics).toBe(false);
    }
  });

  it("is never counted, even if a stale cookie says otherwise", () => {
    const decision = decideConsent({
      regionClass: "us",
      signedIn: false,
      globalPrivacyControl: false,
      record: {
        version: CONSENT_VERSION,
        choices: { analytics: true },
        decidedAt: new Date().toISOString(),
      },
    });

    expect(decision.choices.analytics).toBe(false);
    expect(decision.mayStoreChoice).toBe(false);
  });

  it("still gets the United States privacy-choices link, because the law asks for one", () => {
    const decision = decideConsent({
      regionClass: "us",
      signedIn: false,
      globalPrivacyControl: false,
      record: null,
    });

    expect(decision.privacyChoicesLink).toBe(true);
  });

  it("gets no such link anywhere else", () => {
    for (const regionClass of ["eu", "uk", "other"] as const) {
      expect(
        decideConsent({ ...SIGNED_IN_NEW_VISITOR, regionClass }).privacyChoicesLink,
      ).toBe(false);
    }
  });
});

describe("Accept, Reject and Choose", () => {
  it("are three, in that order", () => {
    expect(CONSENT_ACTIONS.map((action) => action.label)).toEqual([
      "Accept",
      "Reject",
      "Choose",
    ]);
  });

  it("all take their look from one shared style, so none can be made louder", () => {
    // The rule is "rejecting is exactly as easy as accepting". It holds
    // because there is one style object and the bar spreads it into all three
    // buttons — so this reads the component's own source and insists that
    // neither a variant, a size nor an extra class is set on any of them.
    const here = dirname(fileURLToPath(import.meta.url));
    const source = readFileSync(
      resolve(here, "..", "..", "src", "features", "consent", "ConsentBarClient.tsx"),
      "utf8",
    );

    const trio = source.slice(
      source.indexOf("CONSENT_ACTIONS.map"),
      source.indexOf("</div>", source.indexOf("CONSENT_ACTIONS.map")),
    );

    expect(trio).toContain("{...CONSENT_ACTION_STYLE}");
    expect(trio).not.toMatch(/\bvariant=/);
    expect(trio).not.toMatch(/\bsize=/);
    expect(trio).not.toMatch(/\bclassName=/);
    expect(CONSENT_ACTION_STYLE.variant).toBe("outline");
  });

  it("says the same three things about analytics whichever surface is shown", () => {
    const ask = consentWording(decideConsent({ ...SIGNED_IN_NEW_VISITOR, regionClass: "eu" }));
    const notice = consentWording(decideConsent({ ...SIGNED_IN_NEW_VISITOR, regionClass: "us" }));
    const signalled = consentWording(
      decideConsent({ ...SIGNED_IN_NEW_VISITOR, globalPrivacyControl: true }),
    );

    for (const wording of [ask, notice, signalled]) {
      expect(wording.title.length).toBeGreaterThan(0);
      expect(wording.body).toMatch(/never shared|never sold|honoured/i);
    }

    expect(signalled.title).toMatch(/browser/i);
    expect(ask.title).not.toBe(notice.title);
  });
});

describe("the storage register", () => {
  it("gives every key a name, a purpose and a lifetime", () => {
    expect(STORAGE_KEYS.length).toBeGreaterThan(0);

    for (const key of STORAGE_KEYS) {
      expect(key.name.trim().length).toBeGreaterThan(0);
      expect(key.purpose.trim().length).toBeGreaterThan(20);
      expect(key.lifetime.trim().length).toBeGreaterThan(3);
      expect(key.howToChange.trim().length).toBeGreaterThan(3);
    }
  });

  it("names every key only once", () => {
    const names = STORAGE_KEYS.map((key) => key.name);
    expect(new Set(names).size).toBe(names.length);
  });

  it("puts every key in a category the panel actually shows", () => {
    const known = new Set(CONSENT_CATEGORIES.map((category) => category.id));
    for (const key of STORAGE_KEYS) expect(known.has(key.category)).toBe(true);
  });

  it("covers the cookies the site really writes", () => {
    const names = STORAGE_KEYS.map((key) => key.name);
    for (const cookie of [
      "hs_consent",
      "hs_country",
      "hs_currency",
      "hs_units",
      "hs_region_class",
      "hs_gate",
      "hs:mode",
      "hs:theme",
    ]) {
      expect(names).toContain(cookie);
    }
  });

  it("has no session-replay row, in the panel or on the cookie page", () => {
    const everything = JSON.stringify([CONSENT_CATEGORIES, STORAGE_KEYS]).toLowerCase();

    expect(everything).not.toContain("session replay");
    expect(everything).not.toContain("session_replay");
    expect(everything).not.toContain("replay");
    expect(everything).not.toContain("recording of your screen");
  });

  it("offers a switch for product analytics and for nothing else", () => {
    const switchable = CONSENT_CATEGORIES.filter((category) => category.switchable);

    expect(switchable.map((category) => category.id)).toEqual(["analytics"]);
    expect(storageKeysIn("analytics").length).toBeGreaterThan(0);
  });

  it("says plainly that there is no advertising", () => {
    const marketing = CONSENT_CATEGORIES.find((category) => category.id === "marketing");

    expect(marketing?.present).toBe(false);
    expect(marketing?.description).toMatch(/none/i);
  });

  it("keeps the consent cookie's stated lifetime and its real one the same", () => {
    expect(CONSENT_COOKIE_DAYS).toBe(180);
    const row = STORAGE_KEYS.find((key) => key.name === "hs_consent");
    expect(row?.lifetime).toContain(String(CONSENT_COOKIE_DAYS));
  });
});

describe("the consent cookie", () => {
  it("survives a round trip", () => {
    const record = {
      version: CONSENT_VERSION,
      choices: { analytics: true },
      decidedAt: "2026-09-08T10:00:00.000Z",
    };

    expect(parseConsentCookie(formatConsentCookie(record))).toEqual(record);
  });

  it("treats anything it does not understand as no answer at all", () => {
    for (const raw of [
      undefined,
      null,
      "",
      "nonsense",
      "v=2026-09-08",
      "v=2026-09-08&analytics=maybe&at=2026-09-08T10:00:00.000Z",
      "v=2026-09-08&analytics=1&at=not-a-date",
      `v=${"x".repeat(300)}&analytics=1&at=2026-09-08T10:00:00.000Z`,
    ]) {
      expect(parseConsentCookie(raw)).toBeNull();
    }
  });
});

describe("nothing loads before consent", () => {
  it("allows nothing at all with no answer on file", () => {
    expect(featuresAllowedBy(NOTHING_CHOSEN)).toEqual([]);
  });

  it("allows exactly the analytics feature once analytics is agreed", () => {
    expect(featuresAllowedBy(EVERYTHING_CHOSEN)).toEqual(["product-analytics"]);
  });

  it("has nothing from an outside company in the gated list", () => {
    for (const feature of CONSENT_GATED_FEATURES) expect(feature.thirdParty).toBe(false);
  });

  it("records no event while consent is missing, and does not touch the database", async () => {
    vi.resetModules();

    const insert = vi.fn();

    // Somebody is signed in, so the session check passes and the consent check
    // is what the test is actually about.
    vi.doMock("@/server/auth/session", () => ({
      requireSession: () =>
        Promise.resolve({
          userId: "00000000-0000-0000-0000-000000000001",
          email: "someone@example.com",
          role: "authenticated",
          isAnonymous: false,
          isAdmin: false,
          expiresAt: 0,
        }),
    }));

    // If the code under test reaches the database at all, this spy sees it.
    vi.doMock("@/server/db/client", () => ({
      getServerDbClient: () => Promise.resolve({ from: () => ({ insert }) }),
    }));

    const allowed = vi.fn(() => Promise.resolve(false));
    vi.doMock("@/features/consent/server", () => ({ analyticsAllowed: allowed }));

    const { recordEvent } = await import("@/server/dal/analytics");

    const result = await recordEvent({
      name: "listing_view",
      properties: {
        mode: "stay",
        listing_id: "sunny-room-4821",
        is_spotlight: false,
        position: 3,
        source: "search",
      },
    });

    expect(result).toEqual({ written: false, reason: "no-consent" });
    expect(allowed).toHaveBeenCalledTimes(1);
    expect(insert).not.toHaveBeenCalled();

    vi.doUnmock("@/server/auth/session");
    vi.doUnmock("@/server/db/client");
    vi.doUnmock("@/features/consent/server");
    vi.resetModules();
  });
});

/**
 * Takes anything the catalogue allows and refuses everything else. Used below
 * so the compiler's refusal happens on one line, where the expectation is.
 */
function catalogued(event: AnalyticsEvent): AnalyticsEvent {
  return event;
}

describe("the analytics catalogue", () => {
  it("is not empty, and every entry explains itself", () => {
    expect(ANALYTICS_EVENT_NAMES.length).toBeGreaterThan(20);

    for (const name of ANALYTICS_EVENT_NAMES) {
      const definition = ANALYTICS_EVENTS[name];
      expect(definition.purpose.trim().length).toBeGreaterThan(20);
      expect(name).toMatch(/^[a-z][a-z0-9_]*$/);
    }
  });

  it("never lists a property we have promised never to record", () => {
    const banned = new Set<string>(NEVER_RECORDED);

    for (const name of ANALYTICS_EVENT_NAMES) {
      for (const property of ANALYTICS_EVENTS[name].properties) {
        expect(banned.has(property)).toBe(false);
      }
    }
  });

  it("refuses a property the event does not have", () => {
    expect(forbiddenPropertiesIn("job_apply", { job_id: "abc" })).toEqual([]);
    expect(forbiddenPropertiesIn("job_apply", { job_id: "abc", email: "a@b.c" })).toEqual([
      "email",
    ]);
    expect(forbiddenPropertiesIn("search", { query: "two bed pune" })).toEqual(["query"]);
  });

  it("knows a real event name from an invented one", () => {
    expect(isAnalyticsEventName("listing_view")).toBe(true);
    expect(isAnalyticsEventName("listing_viewd")).toBe(false);
    expect(isAnalyticsEventName("toString")).toBe(false);
  });

  it("makes an event that is not in the catalogue a type error", () => {
    // The two lines below are the test, and they are checked by `tsc` rather
    // than at run time. Each says "the next line must not compile". If one of
    // them ever does compile, the type check fails with "unused expectation" —
    // which is exactly the alarm we want when somebody invents an event name
    // in a hurry.

    // @ts-expect-error "listing_viewd" is not in the catalogue.
    const wrongName = catalogued({ name: "listing_viewd", properties: {} });

    // @ts-expect-error "email" is not a property of job_apply, and never will be.
    const wrongProperty = catalogued({ name: "job_apply", properties: { job_id: "a", email: "b@c.d" } });

    const right = catalogued({ name: "job_apply", properties: { job_id: "a" } });

    expect(wrongName).toBeDefined();
    expect(wrongProperty).toBeDefined();
    expect(right.name).toBe("job_apply");
  });
});
