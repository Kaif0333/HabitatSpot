import type { Metadata } from "next";
import { ConsolePageShell } from "../../_shell";

/**
 * Buying and following a featured slot. Ticket HS-085 writes it.
 */
export const metadata: Metadata = {
  title: "Spotlight",
};

export default function Page() {
  return (
    <ConsolePageShell
      overline={"Dashboard"}
      title={"Spotlight"}
      lead={"A featured slot puts one listing at the top of its area for a fixed run. Slots are bought, always labelled as paid, and never mixed into the ordinary results."}
      sections={[
        "Buy a slot",
        "Live standings",
        "Results and history",
      ]}
      checkpoint={"100 %"}
    />
  );
}
