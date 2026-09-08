import type { Metadata } from "next";
import { AdminPageShell } from "../_shell";

/**
 * Admin overview. Ticket HS-072 writes it.
 */
export const metadata: Metadata = {
  title: "Admin",
};

export default function Page() {
  return (
    <AdminPageShell
      overline={"Admin"}
      title={"Overview"}
      lead={"Today in numbers, what the automatic rules did on their own, and the short list of things that need a person."}
      sections={[
        "Today's numbers",
        "Auto-actions today",
        "Payment callbacks and error rate",
        "What needs a person",
      ]}
      checkpoint={"80 %"}
    />
  );
}
