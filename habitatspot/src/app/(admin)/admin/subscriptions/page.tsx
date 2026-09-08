import type { Metadata } from "next";
import { AdminPageShell } from "../../_shell";

/**
 * Subscriptions and money. Ticket HS-088 writes it.
 */
export const metadata: Metadata = {
  title: "Subscriptions",
};

export default function Page() {
  return (
    <AdminPageShell
      overline={"Admin"}
      title={"Subscriptions"}
      lead={"Look up one account's payments, its invoices, any refund, and the raw log of what the payment provider told us."}
      sections={[
        "Look up an account",
        "Invoices",
        "Refunds",
        "Callback log",
      ]}
      checkpoint={"100 %"}
    />
  );
}
