import type { Metadata } from "next";
import { AccountPageShell } from "../../_shell";

/**
 * The consent step, kept separate so it is never buried inside a form. Ticket HS-053 writes it.
 */
export const metadata: Metadata = {
  title: "Your choices",
};

export default function Page() {
  return (
    <AccountPageShell
      overline={"Account"}
      title={"What you are agreeing to"}
      lead={"What we store, what we never store, and the choices that are yours to make. Nothing optional is ticked for you."}
      sections={[
        "What we need to run the site",
        "What is optional, and off unless you turn it on",
        "How to change any of this later",
      ]}
      checkpoint={"80 %"}
    />
  );
}
