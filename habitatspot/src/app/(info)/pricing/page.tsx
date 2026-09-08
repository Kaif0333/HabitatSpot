import type { Metadata } from "next";
import { InfoPageShell } from "../_shell";

/**
 * Pricing — the only two things anyone ever pays for.
 *
 * Ticket HS-026 writes it: the free tier, Premium, Spotlight prices per mode,
 * tax and invoices, and the plain list of what we never charge for.
 */
export const metadata: Metadata = {
  title: "Pricing",
};

export default function Page() {
  return (
    <InfoPageShell
      overline={"Pricing"}
      title={"What costs money, and what never will"}
      lead={"Seekers and candidates are always free. Owners and employers pay for two things only: Premium and Spotlight. Nothing else on this site has a price, and no money ever passes between two people through us."}
      sections={[
        "Hero: the one-line promise",
        "Seekers and candidates are always free",
        "Free against Premium, side by side",
        "Spotlight prices, per mode",
        "Tax and invoices",
        "What we never do",
      ]}
      checkpoint={"20 %"}
    />
  );
}
