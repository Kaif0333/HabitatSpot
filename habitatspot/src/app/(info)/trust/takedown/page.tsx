import type { Metadata } from "next";
import { InfoPageShell } from "../../_shell";

/**
 * Legal and government orders. Ticket HS-035 writes it.
 */
export const metadata: Metadata = {
  title: "Legal and government orders",
  robots: { index: false, follow: false },
};

export default function Page() {
  return (
    <InfoPageShell
      overline={"Trust and safety"}
      title={"Legal and government orders"}
      lead={"For courts, regulators and law-enforcement bodies. An order from a verified government or court address hides the content immediately; the review happens afterwards."}
      sections={[
        "Who this page is for",
        "Order intake form",
        "What happens immediately",
        "Our clocks",
        "What we record, and for how long",
      ]}
      checkpoint={"20 %"}
    />
  );
}
