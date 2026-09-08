import { SERVICE_REGISTER, serviceById } from "./registry";
import type { ServiceId, ServiceRecord, SettingName } from "./registry";

/**
 * Reading the settings a service needs, and refusing loudly when one is missing.
 *
 * Plain English: nothing in this project reads `process.env` on its own. It all
 * comes through here, for two reasons:
 *
 *  · a missing setting names itself — "RESEND_API_KEY is not set" — instead of
 *    turning into a confusing failure three files away;
 *  · the start-up report in `./boot.ts` can list every missing setting at once,
 *    on the day the site starts, rather than one at a time when a visitor
 *    happens to press the button that needs it.
 *
 * Why the names are written out longhand below: the build tool replaces
 * `process.env.NEXT_PUBLIC_...` with the real text only when it is written
 * exactly like that. `process.env[someVariable]` would silently be empty.
 */

/**
 * Every setting the site reads, in one place.
 *
 * Read once when this file is first loaded, which is the same moment the
 * database settings are read (`src/server/db/env.ts`). Changing a value in
 * `.env.local` therefore needs the development server restarted, which is what
 * everybody expects anyway.
 */
const SETTINGS: Record<SettingName, string | undefined> = {
  NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL,
  NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
  NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
  RESEND_API_KEY: process.env.RESEND_API_KEY,
  EMAIL_FROM: process.env.EMAIL_FROM,
  EMAIL_REPLY_TO: process.env.EMAIL_REPLY_TO,
  NEXT_PUBLIC_TURNSTILE_SITE_KEY: process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY,
  TURNSTILE_SECRET_KEY: process.env.TURNSTILE_SECRET_KEY,
  MAP_TILES_UPSTREAM: process.env.MAP_TILES_UPSTREAM,
  SATELLITE_TILES_UPSTREAM: process.env.SATELLITE_TILES_UPSTREAM,
  SATELLITE_TILES_PATH: process.env.SATELLITE_TILES_PATH,
  SATELLITE_TILES_API_KEY: process.env.SATELLITE_TILES_API_KEY,
  ADDRESS_LOOKUP_UPSTREAM: process.env.ADDRESS_LOOKUP_UPSTREAM,
  FX_RATES_UPSTREAM: process.env.FX_RATES_UPSTREAM,
  PAYMENTS_PROVIDER: process.env.PAYMENTS_PROVIDER,
  NEXT_PUBLIC_PAYMENTS_PUBLISHABLE_KEY:
    process.env.NEXT_PUBLIC_PAYMENTS_PUBLISHABLE_KEY,
  PAYMENTS_SECRET_KEY: process.env.PAYMENTS_SECRET_KEY,
  PAYMENTS_WEBHOOK_SECRET: process.env.PAYMENTS_WEBHOOK_SECRET,
  BACKUPS_R2_ACCOUNT_ID: process.env.BACKUPS_R2_ACCOUNT_ID,
  BACKUPS_R2_BUCKET: process.env.BACKUPS_R2_BUCKET,
  BACKUPS_R2_ACCESS_KEY_ID: process.env.BACKUPS_R2_ACCESS_KEY_ID,
  BACKUPS_R2_SECRET_ACCESS_KEY: process.env.BACKUPS_R2_SECRET_ACCESS_KEY,
};

/**
 * "This service has not been set up yet."
 *
 * Thrown by every service stub. It names the service, names each missing
 * setting, and says where to put it — so the person reading the message never
 * has to open a second file to understand it.
 */
export class ServiceNotConfiguredError extends Error {
  readonly kind = "service-not-configured" as const;
  readonly service: ServiceId;
  readonly vendor: string;
  readonly missing: SettingName[];

  constructor(service: ServiceRecord, missing: SettingName[]) {
    super(
      [
        `${service.vendor} is not set up yet, so "${service.purpose}" cannot happen.`,
        missing.length === 1
          ? `The setting ${missing[0]} is missing.`
          : `These settings are missing: ${missing.join(", ")}.`,
        "Copy .env.example to .env.local and fill them in, or add them to the hosting project's environment settings.",
        "Every one of them is explained in .env.example and in src/server/services/registry.ts.",
      ].join(" "),
    );
    this.name = "ServiceNotConfiguredError";
    this.service = service.id;
    this.vendor = service.vendor;
    this.missing = missing;
  }
}

/** True when the refusal was "this service has not been set up". */
export function isServiceNotConfigured(
  error: unknown,
): error is ServiceNotConfiguredError {
  return error instanceof ServiceNotConfiguredError;
}

/** One setting's value, or `undefined`. Blank counts as missing. */
export function readSetting(name: SettingName): string | undefined {
  const value = SETTINGS[name];
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  return trimmed === "" ? undefined : trimmed;
}

/** One setting's value, or the fallback when it has not been set. */
export function settingOr(name: SettingName, fallback: string): string {
  return readSetting(name) ?? fallback;
}

/** The required settings a service is still waiting for, in register order. */
export function missingSettings(id: ServiceId): SettingName[] {
  return serviceById(id)
    .settings.filter((setting) => setting.required && !readSetting(setting.name))
    .map((setting) => setting.name);
}

/** True when every required setting for this service has a value. */
export function isConfigured(id: ServiceId): boolean {
  return missingSettings(id).length === 0;
}

/**
 * Every required setting for this service, or a thrown
 * `ServiceNotConfiguredError` naming the ones that are missing.
 *
 * This is the single line at the top of every live service implementation, and
 * it is what makes the stubs unnecessary anywhere else: a caller either gets
 * working settings or a message that says exactly what to do.
 */
export function requireSettings(
  id: ServiceId,
): Partial<Record<SettingName, string>> {
  const service = serviceById(id);
  const missing = missingSettings(id);
  if (missing.length > 0) throw new ServiceNotConfiguredError(service, missing);

  const values: Partial<Record<SettingName, string>> = {};
  for (const setting of service.settings) {
    const value = readSetting(setting.name);
    if (value !== undefined) values[setting.name] = value;
  }
  return values;
}

/**
 * Refuse, right here, because this service is not set up.
 *
 * Used by the stub half of every service interface. It returns `never`, so
 * TypeScript is happy for a stub method to use it as its whole body.
 */
export function refuseUnconfigured(id: ServiceId): never {
  const service = serviceById(id);
  const missing = missingSettings(id);
  throw new ServiceNotConfiguredError(
    service,
    // A service with no required settings at all can still be switched off by a
    // rule of its own (the satellite key on the live site is the one example).
    // Naming every setting it knows about is more use than naming none.
    missing.length > 0 ? missing : service.settings.map((setting) => setting.name),
  );
}

/** True on the live site. Several services are stricter there than on a laptop. */
export function isLiveSite(): boolean {
  // One definition of "the live site" for the whole codebase, the same one
  // next.config.ts and src/proxy.ts use: the hosting platform marks only the
  // real production deployment as "production". A preview deployment and a
  // built copy on a laptop are both "production" to NODE_ENV, which is why
  // NODE_ENV is the wrong question here.
  return process.env.VERCEL_ENV === "production";
}

/** Which services are still waiting for a setting, worst first. */
export function servicesAwaitingSettings(): {
  service: ServiceRecord;
  missing: SettingName[];
}[] {
  const order: Record<ServiceRecord["dueBy"], number> = {
    now: 0,
    "gate-20": 1,
    "gate-50": 2,
    "gate-100": 3,
  };

  return SERVICE_REGISTER.map((service) => ({
    service,
    missing: missingSettings(service.id),
  }))
    .filter((row) => row.missing.length > 0)
    .sort((a, b) => order[a.service.dueBy] - order[b.service.dueBy]);
}
