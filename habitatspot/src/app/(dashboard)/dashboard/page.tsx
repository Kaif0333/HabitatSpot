import type { Metadata } from "next";
import { ConsolePageShell } from "../_shell";

/**
 * The console overview. Ticket HS-063 writes it.
 */
export const metadata: Metadata = {
  title: "Dashboard",
};

export default function Page() {
  return (
    <ConsolePageShell
      overline={"Dashboard"}
      title={"Your dashboard"}
      lead={"How your listings and jobs are doing, and the short list of things only you can deal with."}
      sections={[
        "Health row",
        "Needs you now",
        "Filter by mode",
        "One upsell tile, and no more",
      ]}
      checkpoint={"80 %"}
    />
  );
}
