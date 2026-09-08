import type { Metadata } from "next";
import { AccountPageShell } from "../../_shell";

/**
 * Enquiries the person sent. Ticket HS-058 writes it.
 */
export const metadata: Metadata = {
  title: "My enquiries",
};

export default function Page() {
  return (
    <AccountPageShell
      overline={"You"}
      title={"Your enquiries"}
      lead={"Every owner you have written to, what state each conversation is in, and what happened to a listing that has since gone."}
      sections={[
        "Filter by status",
        "One row per enquiry",
        "Open it in chat",
        "When a listing has gone",
      ]}
      checkpoint={"80 %"}
    />
  );
}
