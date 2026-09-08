import type { Metadata } from "next";
import { AdminPageShell } from "../../_shell";

/**
 * The numbers the founder reads. Ticket HS-079 writes it.
 */
export const metadata: Metadata = {
  title: "Key numbers",
};

export default function Page() {
  return (
    <AdminPageShell
      overline={"Admin"}
      title={"Key numbers"}
      lead={"The handful of figures that say whether the marketplace is working: live listings, real conversations, replies, and what people paid for."}
      sections={[
        "Live listings by mode",
        "Conversations started",
        "Reply rate",
        "Paid for Premium or Spotlight",
      ]}
      checkpoint={"100 %"}
    />
  );
}
