import type { Metadata } from "next";
import { AccountPageShell } from "../_shell";

/**
 * The chat inbox. Ticket HS-061 writes it.
 */
export const metadata: Metadata = {
  title: "Chat",
};

export default function Page() {
  return (
    <AccountPageShell
      overline={"Chat"}
      title={"Your conversations"}
      lead={"Every conversation you are part of, across all three modes. Phone numbers and email addresses stay hidden until both sides agree to share them."}
      sections={[
        "Filter by mode",
        "Conversation list",
        "Unread badges",
        "Block and report",
      ]}
      checkpoint={"80 %"}
    />
  );
}
