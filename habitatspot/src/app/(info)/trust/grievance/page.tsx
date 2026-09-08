import type { Metadata } from "next";
import { InfoPageShell } from "../../_shell";

/**
 * The grievance desk, with the named officer and the clocks. Ticket HS-034 writes it.
 */
export const metadata: Metadata = {
  title: "Grievance desk",
};

export default function Page() {
  return (
    <InfoPageShell
      overline={"Trust and safety"}
      title={"Grievance desk"}
      lead={"The named person responsible for complaints, how to make one, how long each stage takes, and where to escalate if our answer is not good enough."}
      sections={[
        "The named grievance officer",
        "How to make a complaint",
        "Our clocks: acknowledgement and resolution",
        "Appealing to the Grievance Appellate Committee",
        "Consumer complaints",
        "What we promise if we miss a clock",
      ]}
      checkpoint={"20 %"}
    />
  );
}
