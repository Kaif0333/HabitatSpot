import type { Metadata } from "next";
import { InfoPageShell } from "../../_shell";

/**
 * Report something. Ticket HS-033 writes it.
 */
export const metadata: Metadata = {
  title: "Report something",
  robots: { index: false, follow: false },
};

export default function Page() {
  return (
    <InfoPageShell
      overline={"Trust and safety"}
      title={"Report a listing, a job or a person"}
      lead={"Tell us what is wrong and you get a ticket number straight away, along with what happens next and by when. You do not need an account to report something."}
      sections={[
        "What are you reporting",
        "Reason",
        "Details and evidence",
        "Your ticket number, shown immediately",
        "What happens next, and by when",
      ]}
      checkpoint={"20 %"}
    />
  );
}
