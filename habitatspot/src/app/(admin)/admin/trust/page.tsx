import type { Metadata } from "next";
import { AdminPageShell } from "../../_shell";

/**
 * Trust scores. Ticket HS-075 writes it.
 */
export const metadata: Metadata = {
  title: "Trust scores",
};

export default function Page() {
  return (
    <AdminPageShell
      overline={"Admin"}
      title={"Trust scores"}
      lead={"Who is trusted, why, and the patterns that suggest one person behind several accounts."}
      sections={[
        "Score list",
        "Reuse graph",
        "Velocity alerts",
        "Act on an account",
      ]}
      checkpoint={"80 %"}
    />
  );
}
