import type { Metadata } from "next";
import { AccountPageShell } from "../_shell";

/**
 * The profile. Ticket HS-056 writes it.
 */
export const metadata: Metadata = {
  title: "My profile",
};

export default function Page() {
  return (
    <AccountPageShell
      overline={"You"}
      title={"Your profile"}
      lead={"One account, two faces: the person looking for a room or a home, and the person looking for work. Both live here, and you choose what each one shows."}
      sections={[
        "Header: name, photo, trust ladder",
        "Seeker profile",
        "Candidate profile",
        "How complete your profile is",
        "Privacy shortcuts",
      ]}
      checkpoint={"80 %"}
    />
  );
}
