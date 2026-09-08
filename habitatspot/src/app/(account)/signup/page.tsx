import type { Metadata } from "next";
import { AccountPageShell } from "../_shell";

/**
 * Sign up. Ticket HS-053 writes it.
 */
export const metadata: Metadata = {
  title: "Sign up",
};

export default function Page() {
  return (
    <AccountPageShell
      overline={"Account"}
      title={"Create your account"}
      lead={"One account covers all three modes. Sign up with Google, or with an email address and a password if you would rather not."}
      sections={[
        "Welcome panel",
        "Continue with Google",
        "Email address and password",
        "The 18-or-over tick",
        "Consent notice",
        "A short privacy notice, with links",
      ]}
      checkpoint={"80 %"}
    />
  );
}
