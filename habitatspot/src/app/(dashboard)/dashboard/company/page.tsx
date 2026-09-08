import type { Metadata } from "next";
import { ConsolePageShell } from "../../_shell";

/**
 * The employer profile behind /jobs/company/{slug}. Ticket HS-067 writes it.
 */
export const metadata: Metadata = {
  title: "Employer profile",
};

export default function Page() {
  return (
    <ConsolePageShell
      overline={"Dashboard"}
      title={"Your employer profile"}
      lead={"The business details behind your job posts, the steps that raise your trust ladder, and a preview of the page a candidate sees."}
      sections={[
        "Business details",
        "Trust ladder steps",
        "Hired here",
        "Preview the public page",
      ]}
      checkpoint={"80 %"}
    />
  );
}
