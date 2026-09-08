import type { Metadata } from "next";
import { InfoPageShell } from "../_shell";

/**
 * The Trust & Safety Centre — the front door for anything that has gone wrong.
 *
 * Ticket HS-032 writes it.
 */
export const metadata: Metadata = {
  title: "Trust & Safety Centre",
};

export default function Page() {
  return (
    <InfoPageShell
      overline={"Trust and safety"}
      title={"Trust & Safety Centre"}
      lead={"What our badges actually mean, why no money ever passes between two people through this site, how a report is handled and how long it takes, and exactly who to contact."}
      sections={[
        "What each badge means, and what it does not",
        "We never handle money between users",
        "How a report is handled, step by step",
        "Safety advice, per mode",
        "Who to contact, and how fast we answer",
      ]}
      checkpoint={"20 %"}
    />
  );
}
