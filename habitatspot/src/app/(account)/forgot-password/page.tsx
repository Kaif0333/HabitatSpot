import type { Metadata } from "next";
import { AccountPageShell } from "../_shell";

/**
 * Asking for a reset link. Ticket HS-055 writes it.
 */
export const metadata: Metadata = {
  title: "Forgotten password",
};

export default function Page() {
  return (
    <AccountPageShell
      overline={"Account"}
      title={"Forgotten your password?"}
      lead={"Tell us the email address on the account and we send one link. The link works once and expires quickly."}
      sections={[
        "Your email address",
        "What the email will say",
        "Nothing arrived? what to check",
      ]}
      checkpoint={"80 %"}
    />
  );
}
