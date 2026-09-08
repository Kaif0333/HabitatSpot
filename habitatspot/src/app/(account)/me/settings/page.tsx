import type { Metadata } from "next";
import { AccountPageShell } from "../../_shell";

/**
 * Settings, including the privacy centre and account deletion. Ticket HS-059 writes it.
 */
export const metadata: Metadata = {
  title: "Settings",
};

export default function Page() {
  return (
    <AccountPageShell
      overline={"You"}
      title={"Settings"}
      lead={"Notifications, the devices signed in to this account, your country and currency, whether effects are reduced, everything we hold about you, and how to delete the account for good."}
      sections={[
        "Notifications",
        "Devices signed in",
        "Country, currency, units and language",
        "Reduce effects",
        "Privacy centre: what we hold, and getting a copy",
        "Delete my account",
      ]}
      checkpoint={"80 %"}
    />
  );
}
