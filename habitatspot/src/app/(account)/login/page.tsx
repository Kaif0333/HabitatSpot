import type { Metadata } from "next";
import { AccountPageShell } from "../_shell";

/**
 * Log in. Ticket HS-054 writes it.
 */
export const metadata: Metadata = {
  title: "Log in",
};

export default function Page() {
  return (
    <AccountPageShell
      overline={"Account"}
      title={"Welcome back"}
      lead={"The same account for Stay, Buy and Jobs. A new device gets a notice, so a sign-in you did not make is never silent."}
      sections={[
        "Continue with Google",
        "Email address and password",
        "Offer a fingerprint or a passkey",
        "New device notice",
      ]}
      checkpoint={"80 %"}
    />
  );
}
