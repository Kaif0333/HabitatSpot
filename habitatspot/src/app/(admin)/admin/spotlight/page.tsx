import type { Metadata } from "next";
import { AdminPageShell } from "../../_shell";

/**
 * Spotlight cycles. Ticket HS-087 writes it.
 */
export const metadata: Metadata = {
  title: "Spotlight admin",
};

export default function Page() {
  return (
    <AdminPageShell
      overline={"Admin"}
      title={"Spotlight"}
      lead={"Every cycle, its reserve, what it sold for, and any winner who never paid."}
      sections={[
        "Cycles",
        "Reserves",
        "Results",
        "Unpaid winners",
      ]}
      checkpoint={"100 %"}
    />
  );
}
