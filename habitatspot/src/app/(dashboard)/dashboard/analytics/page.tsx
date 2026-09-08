import type { Metadata } from "next";
import { ConsolePageShell } from "../../_shell";

/**
 * The numbers behind a listing, for Premium. Ticket HS-086 writes it.
 */
export const metadata: Metadata = {
  title: "Analytics",
};

export default function Page() {
  return (
    <ConsolePageShell
      overline={"Dashboard"}
      title={"Analytics"}
      lead={"How many people saw each listing, how many wrote to you, where you sit against others in the same area."}
      sections={[
        "Views by day",
        "Message rate",
        "Where you rank",
        "How the area compares",
      ]}
      checkpoint={"100 %"}
    />
  );
}
