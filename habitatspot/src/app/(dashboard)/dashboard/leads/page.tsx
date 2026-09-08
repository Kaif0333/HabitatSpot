import type { Metadata } from "next";
import { ConsolePageShell } from "../../_shell";

/**
 * People who got in touch. Ticket HS-066 writes it.
 */
export const metadata: Metadata = {
  title: "Leads and applicants",
};

export default function Page() {
  return (
    <ConsolePageShell
      overline={"Dashboard"}
      title={"Leads and applicants"}
      lead={"Everyone who has written to you or applied, in one list, with the contact details hidden until you both agree to share them."}
      sections={[
        "One row per lead",
        "Unhide contact details",
        "Reply in chat",
        "Mark contacted or closed",
      ]}
      checkpoint={"80 %"}
    />
  );
}
