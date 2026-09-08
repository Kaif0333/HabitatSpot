import type { Metadata } from "next";
import { InfoPageShell } from "../_shell";

/**
 * About — what we are building and why.
 *
 * Ticket HS-029 writes it, together with Contact.
 */
export const metadata: Metadata = {
  title: "About",
};

export default function Page() {
  return (
    <InfoPageShell
      overline={"About"}
      title={"What we are building, and why"}
      lead={"A marketplace with no brokerage, where the person who owns the room, the land or the job is the person you talk to. This page says who is behind it and how to reach us."}
      sections={[
        "What we are building and why",
        "Company details: legal name, address, registration",
        "Press",
        "How to contact us",
      ]}
      checkpoint={"20 %"}
    />
  );
}
