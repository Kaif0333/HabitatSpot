import type { Metadata } from "next";
import { ConsolePageShell } from "../../_shell";

/**
 * Everything the person has posted. Ticket HS-064 writes it.
 */
export const metadata: Metadata = {
  title: "My listings and jobs",
};

export default function Page() {
  return (
    <ConsolePageShell
      overline={"Dashboard"}
      title={"Your listings and jobs"}
      lead={"Everything you have posted, in every mode, with what state it is in and what you can do about it."}
      sections={[
        "Filter by mode and status",
        "One row per listing or job",
        "Renew, mark filled, edit",
        "Why something is under review",
      ]}
      checkpoint={"80 %"}
    />
  );
}
