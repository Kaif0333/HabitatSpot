import type { Metadata } from "next";
import { AdminPageShell } from "../../_shell";

/**
 * The moderation queue. Ticket HS-073 writes it.
 */
export const metadata: Metadata = {
  title: "Queue",
};

export default function Page() {
  return (
    <AdminPageShell
      overline={"Admin"}
      title={"Auto-held items"}
      lead={"Everything the rules held back, with a countdown: anything not looked at within 24 hours resolves itself, and the rule that held it can be tuned from here."}
      sections={[
        "Held items",
        "Release",
        "Remove",
        "Auto-resolve countdown",
        "Tune the rule that held it",
      ]}
      checkpoint={"80 %"}
    />
  );
}
