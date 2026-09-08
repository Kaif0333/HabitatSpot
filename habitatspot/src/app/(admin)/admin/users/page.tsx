import type { Metadata } from "next";
import { AdminPageShell } from "../../_shell";

/**
 * Users. Ticket HS-076 writes it.
 */
export const metadata: Metadata = {
  title: "Users",
};

export default function Page() {
  return (
    <AdminPageShell
      overline={"Admin"}
      title={"Users"}
      lead={"Find an account, see the devices and network it signs in from, ban it if it has earned that, and answer its data requests."}
      sections={[
        "Search",
        "Ban",
        "Device and network graph",
        "Data requests",
      ]}
      checkpoint={"80 %"}
    />
  );
}
