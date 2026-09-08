import type { Metadata } from "next";
import { ConsolePageShell } from "../../_shell";

/**
 * The subscription. Ticket HS-084 writes it.
 */
export const metadata: Metadata = {
  title: "Premium",
};

export default function Page() {
  return (
    <ConsolePageShell
      overline={"Dashboard"}
      title={"Premium"}
      lead={"What your plan includes, when it renews, every invoice, and a cancel button that actually cancels."}
      sections={[
        "Your current plan",
        "Renewal date and amount",
        "Invoices",
        "Cancel",
      ]}
      checkpoint={"100 %"}
    />
  );
}
