import type { Metadata } from "next";
import { AccountPageShell } from "../_shell";

/**
 * The one email code, at sign-up. Ticket HS-055 writes it.
 */
export const metadata: Metadata = {
  title: "Check your email",
};

export default function Page() {
  return (
    <AccountPageShell
      overline={"Account"}
      title={"Enter your code"}
      lead={"We send one code, once, when you sign up with an email address. After that we never ask for a code again unless you ask us to."}
      sections={[
        "Enter your code",
        "Send it again",
        "Wrong address? start over",
      ]}
      checkpoint={"80 %"}
    />
  );
}
