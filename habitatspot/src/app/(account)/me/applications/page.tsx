import type { Metadata } from "next";
import { AccountPageShell } from "../../_shell";

/**
 * Job applications the person sent. Ticket HS-058 writes it.
 */
export const metadata: Metadata = {
  title: "My applications",
};

export default function Page() {
  return (
    <AccountPageShell
      overline={"You"}
      title={"Your applications"}
      lead={"Every job you applied for, whether the employer has replied, and what happened to a job that has since expired."}
      sections={[
        "Filter by status",
        "One row per application",
        "Open it in chat",
        "When a job has expired",
      ]}
      checkpoint={"80 %"}
    />
  );
}
