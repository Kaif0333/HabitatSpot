import type { Metadata } from "next";
import { AdminPageShell } from "../../_shell";

/**
 * Reports from the public. Ticket HS-074 writes it.
 */
export const metadata: Metadata = {
  title: "Reports",
};

export default function Page() {
  return (
    <AdminPageShell
      overline={"Admin"}
      title={"Reports"}
      lead={"Reports grouped by what they are about, weighted by who sent them, with the automatic outcome and the appeal thread attached."}
      sections={[
        "Grouped by target",
        "Weighted score",
        "Reporter history",
        "Automatic outcome",
        "Appeal thread",
      ]}
      checkpoint={"80 %"}
    />
  );
}
