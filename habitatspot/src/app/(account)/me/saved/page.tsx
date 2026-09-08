import type { Metadata } from "next";
import { AccountPageShell } from "../../_shell";

/**
 * Saved things and saved searches. Ticket HS-057 writes it.
 */
export const metadata: Metadata = {
  title: "Saved",
};

export default function Page() {
  return (
    <AccountPageShell
      overline={"You"}
      title={"Saved"}
      lead={"Everything you kept, in all three modes, plus the searches you asked to be told about."}
      sections={[
        "Mode tabs",
        "Saved items",
        "Saved searches",
        "Where alerts are sent",
      ]}
      checkpoint={"80 %"}
    />
  );
}
