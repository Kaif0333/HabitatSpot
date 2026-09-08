import type { Metadata } from "next";
import { AccountPageShell } from "../_shell";

/**
 * The notification list. Ticket HS-060 writes it.
 */
export const metadata: Metadata = {
  title: "Notifications",
};

export default function Page() {
  return (
    <AccountPageShell
      overline={"You"}
      title={"Notifications"}
      lead={"Replies, saved-search alerts and anything we had to tell you about your own listings, newest and unread first."}
      sections={[
        "Unread first",
        "One row per notification",
        "Mark all as read",
        "Notification settings",
      ]}
      checkpoint={"80 %"}
    />
  );
}
