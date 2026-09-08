import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/**
 * The service register, proved.
 *
 * Plain English: this file checks the six promises HabitatSpot makes about the
 * companies it uses, so that none of them can quietly stop being true.
 *
 *  1. Every outside service is named once, with its region and its cost.
 *  2. A service that is not set up refuses out loud, naming the setting.
 *  3. The processors table on the privacy page is built from that same list,
 *     not typed by hand, so the page cannot fall behind.
 *  4. Fonts come from our own domain and nowhere else.
 *  5. Map tiles and address lookup go through our own domain, with caching and
 *     a rate-limit check that is really called.
 *  6. Every setting is in `.env.example`, explained, and a missing one names
 *     itself at start-up rather than at the first request.
 */

/** The app folder, worked out from this file rather than assumed. */
const APP_DIR = resolve(fileURLToPath(new URL("../../", import.meta.url)));

/** Every setting the register can ask for. Cleared before each test. */
const SETTING_NAMES = [
  "NEXT_PUBLIC_SITE_URL",
  "NEXT_PUBLIC_SUPABASE_URL",
  "NEXT_PUBLIC_SUPABASE_ANON_KEY",
  "SUPABASE_SERVICE_ROLE_KEY",
  "RESEND_API_KEY",
  "EMAIL_FROM",
  "EMAIL_REPLY_TO",
  "NEXT_PUBLIC_TURNSTILE_SITE_KEY",
  "TURNSTILE_SECRET_KEY",
  "MAP_TILES_UPSTREAM",
  "SATELLITE_TILES_UPSTREAM",
  "SATELLITE_TILES_PATH",
  "SATELLITE_TILES_API_KEY",
  "ADDRESS_LOOKUP_UPSTREAM",
  "FX_RATES_UPSTREAM",
  "PAYMENTS_PROVIDER",
  "NEXT_PUBLIC_PAYMENTS_PUBLISHABLE_KEY",
  "PAYMENTS_SECRET_KEY",
  "PAYMENTS_WEBHOOK_SECRET",
  "BACKUPS_R2_ACCOUNT_ID",
  "BACKUPS_R2_BUCKET",
  "BACKUPS_R2_ACCESS_KEY_ID",
  "BACKUPS_R2_SECRET_ACCESS_KEY",
] as const;

const originalEnv = { ...process.env };

beforeEach(() => {
  vi.resetModules();
  for (const name of SETTING_NAMES) delete process.env[name];
});

afterEach(() => {
  vi.restoreAllMocks();
  for (const name of SETTING_NAMES) delete process.env[name];
  for (const [name, value] of Object.entries(originalEnv)) {
    if (value !== undefined) process.env[name] = value;
  }
});

/** Loads the folder fresh, so the settings set just above are the ones read. */
async function loadServices() {
  return import("@/server/services");
}

/** Every file under a folder, with the extensions we care about. */
function filesUnder(folder: string, extensions: string[]): string[] {
  const found: string[] = [];
  const walk = (directory: string) => {
    for (const entry of readdirSync(directory)) {
      const full = join(directory, entry);
      if (statSync(full).isDirectory()) {
        if (entry === "node_modules" || entry === ".next") continue;
        walk(full);
        continue;
      }
      if (extensions.some((extension) => entry.endsWith(extension))) found.push(full);
    }
  };
  walk(folder);
  return found;
}

// ─────────────────────────────────────────────────────────────────────────────
// 1. Every outside service is named once, with a region
// ─────────────────────────────────────────────────────────────────────────────

describe("the register names every outside service once", () => {
  /** The nine from the founder's answer to question 10. */
  const REQUIRED = [
    "email",
    "map-tiles",
    "satellite-tiles",
    "address-lookup",
    "bot-check",
    "exchange-rates",
    "error-capture",
    "payments",
    "backups",
  ];

  it("has a row for each of the nine services the founder chose", async () => {
    const { SERVICE_REGISTER } = await loadServices();
    const ids = SERVICE_REGISTER.map((service) => service.id);

    for (const required of REQUIRED) {
      expect(ids.filter((id) => id === required)).toHaveLength(1);
    }
  });

  it("names no service twice", async () => {
    const { SERVICE_REGISTER } = await loadServices();
    const ids = SERVICE_REGISTER.map((service) => service.id);
    const vendors = SERVICE_REGISTER.map((service) => service.vendor);

    expect(new Set(ids).size).toBe(ids.length);
    expect(new Set(vendors).size).toBe(vendors.length);
  });

  it("gives every service a region, a purpose, a cost and a personal-data answer", async () => {
    const { SERVICE_REGISTER } = await loadServices();

    for (const service of SERVICE_REGISTER) {
      expect(service.region.trim(), `${service.vendor} has no region`).not.toBe("");
      expect(service.purpose.trim(), `${service.vendor} has no purpose`).not.toBe("");
      expect(service.monthlyCost.trim(), `${service.vendor} has no cost`).not.toBe("");
      expect(
        service.personalData.trim(),
        `${service.vendor} does not say what of a person's reaches it`,
      ).not.toBe("");
    }
  });

  it("keeps the map, the satellite picture and address lookup off the browser", async () => {
    const { serviceById } = await loadServices();

    for (const id of ["map-tiles", "satellite-tiles", "address-lookup"] as const) {
      expect(serviceById(id).reach).toBe("proxied-through-us");
    }
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// 2. A service that is not set up refuses out loud
// ─────────────────────────────────────────────────────────────────────────────

describe("a service that is not set up refuses, by name", () => {
  it("email names RESEND_API_KEY", async () => {
    const { getEmailService, isServiceNotConfigured } = await loadServices();
    const email = getEmailService();

    expect(email.ready).toBe(false);
    await expect(
      email.send({ to: "someone@example.com", subject: "Hello", text: "Hello" }),
    ).rejects.toSatisfy(
      (error: unknown) =>
        isServiceNotConfigured(error) && error.missing.includes("RESEND_API_KEY"),
    );
  });

  it("email works the moment its settings are filled in", async () => {
    process.env.RESEND_API_KEY = "test-key";
    process.env.EMAIL_FROM = "HabitatSpot <hello@example.com>";

    const { getEmailService } = await loadServices();
    expect(getEmailService().ready).toBe(true);
  });

  it("payments names its four settings and never trusts an unsigned callback", async () => {
    const { getPaymentsService, isServiceNotConfigured } = await loadServices();
    const payments = getPaymentsService();

    expect(payments.ready).toBe(false);
    expect(payments.verifyCallbackSignature("{}", "anything")).toBe(false);
    await expect(
      payments.createCheckout({
        kind: "premium",
        amountMinorUnits: 49_900,
        currency: "INR",
        reference: "test",
      }),
    ).rejects.toSatisfy(
      (error: unknown) =>
        isServiceNotConfigured(error) && error.missing.includes("PAYMENTS_SECRET_KEY"),
    );
  });

  it("the satellite picture refuses on the live site until a key is set", async () => {
    // The licence decision of 5 September 2026: keyless is a review-page-only
    // arrangement, so the live site must refuse rather than break it quietly.
    // "The live site" means the hosting platform's real production deployment
    // (VERCEL_ENV), not any built server: a preview deployment also runs with
    // NODE_ENV=production and must keep the keyless picture for stage review.
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("VERCEL_ENV", "production");

    try {
      const { getSatelliteTilesService, isServiceNotConfigured } = await loadServices();
      const satellite = getSatelliteTilesService();

      expect(satellite.ready).toBe(false);
      await expect(satellite.fetchTile({ z: 1, x: 0, y: 0 })).rejects.toSatisfy(
        isServiceNotConfigured,
      );
    } finally {
      vi.unstubAllEnvs();
    }
  });

  it("a preview deployment keeps the keyless satellite picture for stage review", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("VERCEL_ENV", "preview");

    try {
      const { getSatelliteTilesService } = await loadServices();
      expect(getSatelliteTilesService().ready).toBe(true);
    } finally {
      vi.unstubAllEnvs();
    }
  });

  it("every unconfigured service refuses on every method it offers", async () => {
    const services = await loadServices();
    const { isServiceNotConfigured } = services;

    const getters = Object.entries(services).filter(
      ([name, value]) => /^get[A-Z].*Service$/.test(name) && typeof value === "function",
    ) as [string, () => Record<string, unknown>][];

    // The folder is read from its own exports rather than from a list, so a
    // service added next month is covered the moment it is saved.
    expect(getters.length).toBeGreaterThanOrEqual(9);

    for (const [name, getter] of getters) {
      const service = getter();
      if (service.ready !== false) continue;

      for (const [method, value] of Object.entries(service)) {
        if (typeof value !== "function") continue;
        const answer = (value as (...args: unknown[]) => unknown).call(service);

        if (answer instanceof Promise) {
          await expect(answer, `${name}.${method} should refuse`).rejects.toSatisfy(
            isServiceNotConfigured,
          );
        } else {
          // A method that answers a plain yes or no must answer "no" when the
          // service is not set up — never "yes".
          expect(answer, `${name}.${method} should not say yes`).not.toBe(true);
        }
      }
    }
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// 3. The privacy page's processors table is generated, not typed
// ─────────────────────────────────────────────────────────────────────────────

describe("the processors table is built from the register", () => {
  it("has exactly one row per service, in the same order", async () => {
    const { SERVICE_REGISTER } = await loadServices();
    const { PROCESSOR_ROWS } = await import("@/content/legal/processors");

    expect(PROCESSOR_ROWS.map((row) => row.id)).toEqual(
      SERVICE_REGISTER.map((service) => service.id),
    );
    for (const [index, row] of PROCESSOR_ROWS.entries()) {
      expect(row.name).toBe(SERVICE_REGISTER[index]!.vendor);
      expect(row.region).toBe(SERVICE_REGISTER[index]!.region);
    }
  });

  it("does not type a single company name into the page's own file", async () => {
    const { SERVICE_REGISTER } = await loadServices();
    const source = readFileSync(
      join(APP_DIR, "src", "content", "legal", "processors.ts"),
      "utf8",
    );

    for (const service of SERVICE_REGISTER) {
      // "Supabase", "Resend", "Razorpay" and the rest belong in the register.
      // A name typed here would be a second copy, and a second copy drifts.
      const firstWord = service.vendor.split(" ")[0]!;
      if (firstWord === "HabitatSpot") continue;
      expect(source, `${firstWord} is typed into the privacy page's own file`).not.toContain(
        firstWord,
      );
    }
  });

  it("tells a reader, for every service, whether their browser contacts it", async () => {
    const { PROCESSOR_ROWS } = await import("@/content/legal/processors");

    for (const row of PROCESSOR_ROWS) {
      expect(row.contact.trim(), `${row.name} does not say`).not.toBe("");
      expect(row.personalData.trim(), `${row.name} does not say`).not.toBe("");
    }
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// 4. Fonts come from our own domain and nowhere else
// ─────────────────────────────────────────────────────────────────────────────

describe("fonts are ours", () => {
  /** Every place a typeface is commonly fetched from. */
  const FONT_HOSTS = [
    "fonts.googleapis.com",
    "fonts.gstatic.com",
    "use.typekit.net",
    "p.typekit.net",
    "fonts.bunny.net",
    "fonts.cdnfonts.com",
    "cdn.jsdelivr.net/npm/@fontsource",
    "use.fontawesome.com",
  ];

  it("no file anywhere in the site asks a font company for a typeface", () => {
    const files = [
      ...filesUnder(join(APP_DIR, "src"), [".ts", ".tsx", ".css", ".js", ".mjs"]),
      ...filesUnder(join(APP_DIR, "public"), [".css", ".html", ".webmanifest"]),
    ].filter((file) => !file.endsWith("services.spec.ts"));

    for (const file of files) {
      const source = readFileSync(file, "utf8");
      for (const host of FONT_HOSTS) {
        expect(source, `${file} fetches a typeface from ${host}`).not.toContain(host);
      }
    }
  });

  it("the layout loads its typefaces through the framework, which serves them from our own domain", () => {
    const layout = readFileSync(join(APP_DIR, "src", "app", "layout.tsx"), "utf8");

    // `next/font` downloads the files at build time and serves them from our
    // own address. No request ever leaves the visitor's browser for a font.
    expect(layout).toContain("next/font");
    expect(layout).not.toContain("<link rel=\"stylesheet\"");
  });

  it("the security policy allows a typeface from our own domain only", () => {
    const proxy = readFileSync(join(APP_DIR, "src", "proxy.ts"), "utf8");
    const fontRule = proxy
      .split(/\r?\n/)
      .find((line) => line.includes("font-src"));

    expect(fontRule, "the policy has no font-src rule at all").toBeDefined();
    expect(fontRule!).toContain("'self'");
    // A typeface may come from our own files and from nowhere else. Any web
    // address here would mean a font company being told who is reading.
    expect(fontRule!).not.toContain("http");
  });

  it("the stylesheet pulls in nothing from another web address", () => {
    const css = readFileSync(join(APP_DIR, "src", "app", "globals.css"), "utf8");
    expect(css).not.toMatch(/@import\s+url\(\s*["']?https?:/i);
    expect(css).not.toMatch(/@font-face[\s\S]{0,400}?src:[^;]*https?:/i);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// 5. The two proxies: our own domain, with caching and a rate-limit check
// ─────────────────────────────────────────────────────────────────────────────

describe("the map and address lookup go through our own domain", () => {
  it("the address lookup asks the rate limiter before it asks anybody else", async () => {
    const { setRateLimiter } = await loadServices();
    const upstream = vi.fn();
    vi.stubGlobal("fetch", upstream);

    setRateLimiter(async () => ({ allowed: false, retryAfterSeconds: 30 }));
    try {
      const { GET } = await import("@/app/api/geocode/route");
      const response = await GET(new Request("https://habitatspot.com/api/geocode?q=Indiranagar"));

      expect(response.status).toBe(429);
      expect(response.headers.get("retry-after")).toBe("30");
      expect(upstream).not.toHaveBeenCalled();
    } finally {
      setRateLimiter();
    }
  });

  it("the address lookup refuses a search too short to mean anything", async () => {
    const upstream = vi.fn();
    vi.stubGlobal("fetch", upstream);

    const { GET } = await import("@/app/api/geocode/route");
    const response = await GET(new Request("https://habitatspot.com/api/geocode?q=a"));

    expect(response.status).toBe(400);
    expect(upstream).not.toHaveBeenCalled();
  });

  it("the address lookup sends the words on and nothing about the visitor", async () => {
    const upstream = vi.fn(async () =>
      Response.json({
        features: [
          {
            geometry: { coordinates: [77.64, 12.97] },
            properties: { name: "Indiranagar", city: "Bengaluru", country: "India" },
          },
        ],
      }),
    );
    vi.stubGlobal("fetch", upstream);

    const { GET } = await import("@/app/api/geocode/route");
    const response = await GET(
      new Request("https://habitatspot.com/api/geocode?q=Indiranagar", {
        headers: { cookie: "hs_session=secret", "x-hs-client-key": "abc" },
      }),
    );

    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toContain("s-maxage=");

    const body = (await response.json()) as { data: { label: string }[] };
    expect(body.data[0]!.label).toContain("Indiranagar");

    // What actually left the building: the words, and nothing else.
    const [url, options] = upstream.mock.calls[0] as unknown as [URL, RequestInit];
    expect(url.hostname).toBe("photon.komoot.io");
    expect(url.searchParams.get("q")).toBe("Indiranagar");
    expect(options.credentials).toBe("omit");
    expect(options.referrerPolicy).toBe("no-referrer");
    expect(JSON.stringify(options.headers)).not.toContain("hs_session");
  });

  it("a map square comes back with a cache header, so it is not fetched twice", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(
        async () =>
          new Response(new Uint8Array([1, 2, 3]), {
            headers: { "content-type": "application/x-protobuf" },
          }),
      ),
    );

    const { GET } = await import("@/app/api/tiles/map/[...path]/route");
    const response = await GET(
      new Request("https://habitatspot.com/api/tiles/map/planet/12/1/1.pbf"),
      { params: Promise.resolve({ path: ["planet", "12", "1", "1.pbf"] }) },
    );

    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toContain("s-maxage=");
    expect(response.headers.get("content-type")).toBe("application/x-protobuf");
  });

  it("a map style document is rewritten so the browser never leaves our domain", async () => {
    const { rewriteStyleDocument } = await loadServices();

    const rewritten = rewriteStyleDocument(
      JSON.stringify({
        sources: { p: { tiles: ["https://tiles.openfreemap.org/planet/{z}/{x}/{y}.pbf"] } },
        glyphs: "https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf",
        sprite: "https://tiles.openfreemap.org/sprites/ofm",
      }),
      "https://tiles.openfreemap.org",
      "https://habitatspot.com/api/tiles/map",
    );

    expect(rewritten).not.toContain("openfreemap.org");
    expect(rewritten).toContain("https://habitatspot.com/api/tiles/map/fonts/");
  });

  it("refuses a satellite square that is not on the map", async () => {
    const upstream = vi.fn();
    vi.stubGlobal("fetch", upstream);
    // The refusal is recorded in our own error log, which is the point; the
    // line is silenced here only so the test output stays readable.
    vi.spyOn(console, "error").mockImplementation(() => {});

    const { GET } = await import("@/app/api/tiles/satellite/[z]/[x]/[y]/route");
    const response = await GET(
      new Request("https://habitatspot.com/api/tiles/satellite/2/99/99"),
      { params: Promise.resolve({ z: "2", x: "99", y: "99" }) },
    );

    expect(response.status).toBe(400);
    expect(upstream).not.toHaveBeenCalled();
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// 6. Settings: all in .env.example, all explained, all named at start-up
// ─────────────────────────────────────────────────────────────────────────────

describe("every setting is written down and names itself when missing", () => {
  const envExample = readFileSync(join(APP_DIR, ".env.example"), "utf8");
  const envLines = envExample.split(/\r?\n/);

  it("names every setting the register asks for, with an explanation above it", async () => {
    const { allSettingNames } = await loadServices();

    for (const name of allSettingNames()) {
      const index = envLines.findIndex((line) => line.startsWith(`${name}=`));
      expect(index, `${name} is missing from .env.example`).toBeGreaterThan(-1);

      const above = envLines[index - 1] ?? "";
      expect(
        above.trimStart().startsWith("#") && above.replace(/[#\s─]/g, "").length > 10,
        `${name} has no plain-English explanation directly above it in .env.example`,
      ).toBe(true);
    }
  });

  it("mentions each setting exactly once, so two lines cannot disagree", async () => {
    const { allSettingNames } = await loadServices();

    for (const name of allSettingNames()) {
      const declarations = envLines.filter((line) => line.startsWith(`${name}=`));
      expect(declarations, `${name} is declared more than once`).toHaveLength(1);
    }
  });

  it("names the missing settings at start-up, in words a non-technical reader can act on", async () => {
    const { serviceReport } = await loadServices();
    const report = serviceReport();
    const text = report.lines.join("\n");

    expect(report.gaps.length).toBeGreaterThan(0);
    expect(text).toContain("RESEND_API_KEY");
    expect(text).toContain("20 % checkpoint");
    expect(text).toContain(".env.example");
    // The report has to name the company, not only the setting, or the founder
    // cannot tell which account to go and look at.
    expect(text).toContain("Resend");
  });

  it("reports nothing missing once every setting is filled in", async () => {
    for (const name of SETTING_NAMES) process.env[name] = "filled-in";

    const { serviceReport } = await loadServices();
    const report = serviceReport();

    expect(report.gaps).toEqual([]);
    expect(report.ready).toHaveLength(report.total);
  });

  it("treats a setting left blank as missing, not as set", async () => {
    process.env.RESEND_API_KEY = "   ";

    const { missingSettings } = await loadServices();
    expect(missingSettings("email")).toContain("RESEND_API_KEY");
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// 7. Error capture keeps personal details out of the log
// ─────────────────────────────────────────────────────────────────────────────

describe("error capture never records anything personal", () => {
  it("blanks email addresses, phone numbers, links and long keys", async () => {
    const { scrub } = await loadServices();

    const scrubbed = scrub(
      "Failed for priya@example.com on +91 98765 43210 at https://habitatspot.com/stay/x?token=abc",
    );

    expect(scrubbed).not.toContain("priya@example.com");
    expect(scrubbed).not.toContain("98765");
    expect(scrubbed).not.toContain("token=abc");
  });

  it("records what broke without ever throwing itself", async () => {
    const { getErrorCaptureService, setErrorLogSink } = await loadServices();
    const written: unknown[] = [];
    setErrorLogSink((entry) => {
      written.push(entry);
      throw new Error("the log itself is broken");
    });

    try {
      const entry = await getErrorCaptureService().capture({
        where: "test",
        error: new Error("Could not reach sam@example.com"),
      });

      expect(entry.message).not.toContain("sam@example.com");
      expect(written).toHaveLength(1);
    } finally {
      setErrorLogSink();
    }
  });
});
