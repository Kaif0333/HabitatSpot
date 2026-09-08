import type { Metadata } from "next";
import { InfoPageShell } from "../_shell";

/**
 * Contact — the ordinary way in, next to the grievance desk.
 *
 * Ticket HS-029 writes it.
 */
export const metadata: Metadata = {
  title: "Contact",
};

export default function Page() {
  return (
    <InfoPageShell
      overline={"Contact"}
      title={"Contact us"}
      lead={"An ordinary question goes here. A complaint, a safety problem or a legal order goes to the Trust & Safety Centre instead, where it gets a ticket number and a clock."}
      sections={[
        "Contact form, with a ticket number on submit",
        "What to send here and what to send to the grievance desk",
        "Company details and postal address",
        "How long a reply takes",
      ]}
      checkpoint={"20 %"}
    />
  );
}
