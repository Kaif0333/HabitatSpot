import { settingOr } from "@/server/services/config";

import { hoursInWords, type Clock } from "./clocks";
import { OFFICER } from "./grievance";

/**
 * The acknowledgement emails.
 *
 * Plain English: a grievance desk that cannot send an acknowledgement is not a
 * grievance desk. This file writes the two messages we owe somebody the moment
 * they complain — one for a report, one for a grievance — and nothing else.
 *
 * Plain text only, on purpose. A formatted email would need colours typed into
 * it, and the whole site takes its colours from one stylesheet; more to the
 * point, an acknowledgement is four short paragraphs and a reference number,
 * and formatting adds nothing to that. Every mail reader in the world shows it
 * correctly.
 *
 * Nothing the person typed is quoted back. The email carries their reference,
 * the clocks and the link, and that is all — an email can be read over a
 * shoulder or forwarded by mistake, and a complaint is a private thing.
 */

/** Where the tracker lives, for the link in the message. */
function trackerUrl(reference: string): string {
  const site = settingOr("NEXT_PUBLIC_SITE_URL", "https://habitatspot.vercel.app").replace(/\/+$/, "");
  return `${site}/trust/grievance/${reference}`;
}

/** The sign-off, naming the officer, so a reply knows who it is going to. */
function signOff(): string {
  return [`${OFFICER.name}`, OFFICER.role, "HabitatSpot"].join("\n");
}

/** The two lines that are on every message we send about a complaint. */
const NEVER_MONEY =
  "HabitatSpot never takes money between two users, and we never send booking codes or ask you to pay a fee. Anyone who says otherwise on this site is not us.";

/** What a caller hands over to build a report acknowledgement. */
export type ReportAcknowledgement = {
  readonly reference: string;
  /** The reason they picked, in the words they read on the form. */
  readonly reasonLabel: string;
  /** The clock that reason runs on. */
  readonly clock: Clock;
};

/** The acknowledgement for a report. */
export function reportAcknowledgementEmail(input: ReportAcknowledgement): {
  subject: string;
  text: string;
} {
  const { reference, reasonLabel, clock } = input;

  return {
    subject: `Your report has a number: ${reference}`,
    text: [
      `Your report reached us and has the reference ${reference}.`,
      "",
      `You reported: ${reasonLabel.toLowerCase()}.`,
      "",
      "Nothing more is needed from you. You can follow it here, with the reference alone and no account:",
      trackerUrl(reference),
      "",
      "What happens next",
      `1. We confirm we have it within ${hoursInWords(clock.acknowledgeHours)}. This message is that confirmation.`,
      "2. A person reads it against the rule it falls under, and weighs it alongside anything else reported about the same thing.",
      `3. It is settled within ${hoursInWords(clock.resolveHours)} — including when the answer is that we did nothing, and why.`,
      "",
      "If you have more to add, the tracker page has a form for it. Keep the reference; it is how we find your report.",
      "",
      NEVER_MONEY,
      "",
      signOff(),
    ].join("\n"),
  };
}

/** What a caller hands over to build a grievance acknowledgement. */
export type GrievanceAcknowledgement = {
  readonly reference: string;
  /** The complaint type they picked. */
  readonly categoryLabel: string;
  readonly clock: Clock;
};

/** The acknowledgement for a complaint to the grievance officer. */
export function grievanceAcknowledgementEmail(input: GrievanceAcknowledgement): {
  subject: string;
  text: string;
} {
  const { reference, categoryLabel, clock } = input;

  return {
    subject: `Your complaint has a number: ${reference}`,
    text: [
      `Your complaint reached the grievance desk and has the reference ${reference}.`,
      "",
      `It is filed under: ${categoryLabel.toLowerCase()}.`,
      "",
      "Follow it here, with the reference alone and no account:",
      trackerUrl(reference),
      "",
      "The clocks we hold ourselves to",
      `· Acknowledged within ${hoursInWords(clock.acknowledgeHours)}. This message is that acknowledgement.`,
      `· Settled within ${hoursInWords(clock.resolveHours)}, with the decision written in plain words.`,
      "",
      `It is being handled by ${OFFICER.name}, ${OFFICER.role}. If you disagree with the decision you may take it to the Grievance Appellate Committee within 30 days, and the tracker page says how.`,
      "",
      NEVER_MONEY,
      "",
      signOff(),
    ].join("\n"),
  };
}
