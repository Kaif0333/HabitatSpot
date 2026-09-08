import type { Metadata } from "next";
import { AccountPageShell } from "../_shell";

/**
 * Setting the new password. Ticket HS-055 writes it.
 */
export const metadata: Metadata = {
  title: "Set a new password",
};

export default function Page() {
  return (
    <AccountPageShell
      overline={"Account"}
      title={"Set a new password"}
      lead={"Choose a new password. Every other device signed in to this account is signed out, so a stolen session cannot outlive the reset."}
      sections={[
        "Your new password",
        "Signed out everywhere else",
        "Back to logging in",
      ]}
      checkpoint={"80 %"}
    />
  );
}
