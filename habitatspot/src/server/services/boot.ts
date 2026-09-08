import { isLiveSite, servicesAwaitingSettings } from "./config";
import { SERVICE_REGISTER } from "./registry";
import type { ServiceDueBy, ServiceId, SettingName } from "./registry";

/**
 * The start-up check: a missing setting names itself, on the day the site
 * starts, instead of failing in front of a visitor weeks later.
 *
 * Plain English: without this, a forgotten email key is discovered by the first
 * person whose grievance ticket never gets an acknowledgement. With it, the
 * server says so in its own log the moment it starts, in words a non-technical
 * reader can act on:
 *
 *     HabitatSpot — services not set up yet
 *     · Resend (needed by the 20 % checkpoint) — RESEND_API_KEY, EMAIL_FROM
 *       Sending email we owe somebody: the one sign-up code, ticket
 *       acknowledgements, notification and digest email.
 *
 * Call it once, from the framework's start-up file (`src/instrumentation.ts`),
 * inside `register()`. Calling it twice prints nothing the second time.
 */

/** How each stage reads in the report. */
const DUE_BY_WORDS: Record<ServiceDueBy, string> = {
  now: "needed now",
  "gate-20": "needed by the 20 % checkpoint",
  "gate-50": "needed by the 50 % checkpoint",
  "gate-100": "needed by the 100 % checkpoint, when money is first taken",
};

/** One service that is still waiting for something. */
export type ServiceGap = {
  service: ServiceId;
  vendor: string;
  purpose: string;
  dueBy: ServiceDueBy;
  missing: SettingName[];
};

/** What the check found. */
export type ServiceReport = {
  /** How many services the register names. */
  total: number;
  /** The ones that are ready to be used. */
  ready: ServiceId[];
  /** The ones still waiting for a setting, most urgent first. */
  gaps: ServiceGap[];
  /** The report as it is written to the log, so a test can read the words. */
  lines: string[];
};

/** Printed once per server, not once per request. */
let alreadyReported = false;

/** Works out what is missing, without printing anything. */
export function serviceReport(): ServiceReport {
  const waiting = servicesAwaitingSettings();
  const gaps: ServiceGap[] = waiting.map(({ service, missing }) => ({
    service: service.id,
    vendor: service.vendor,
    purpose: service.purpose,
    dueBy: service.dueBy,
    missing,
  }));

  const gapIds = new Set(gaps.map((gap) => gap.service));
  const ready = SERVICE_REGISTER.filter((service) => !gapIds.has(service.id)).map(
    (service) => service.id,
  );

  const lines: string[] =
    gaps.length === 0
      ? [
          `HabitatSpot — all ${SERVICE_REGISTER.length} services in the register are set up.`,
        ]
      : [
          `HabitatSpot — ${gaps.length} of ${SERVICE_REGISTER.length} services are not set up yet.`,
          "Each line names the settings it is waiting for. They are all explained in .env.example.",
          ...gaps.flatMap((gap) => [
            `  · ${gap.vendor} (${DUE_BY_WORDS[gap.dueBy]}) — ${gap.missing.join(", ")}`,
            `    ${gap.purpose}`,
          ]),
          "Copy .env.example to .env.local and fill them in, or add them to the hosting project's environment settings.",
        ];

  return { total: SERVICE_REGISTER.length, ready, gaps, lines };
}

/**
 * Writes the report to the server's own log.
 *
 * A service that is needed *now* and is missing a setting is written as an
 * error, because the site cannot do its job without it. One that is not needed
 * until a later checkpoint is written as a warning, because on the day this
 * runs that is a plan, not a fault.
 *
 * It never stops the server. A build that refuses to start because stage S4's
 * payment keys are not in place yet would be a check nobody could live with,
 * and every one of these services already refuses loudly at the moment it is
 * actually used.
 */
export function reportServiceConfiguration(
  options: { force?: boolean } = {},
): ServiceReport {
  const report = serviceReport();
  if (alreadyReported && !options.force) return report;
  alreadyReported = true;

  const urgent = report.gaps.some((gap) => gap.dueBy === "now");
  const text = report.lines.join("\n");

  if (report.gaps.length === 0) {
    console.info(text);
  } else if (urgent || isLiveSite()) {
    console.error(text);
  } else {
    console.warn(text);
  }

  return report;
}

/** Lets a test start from a clean slate. Not used by the site itself. */
export function resetServiceReportForTests(): void {
  alreadyReported = false;
}
