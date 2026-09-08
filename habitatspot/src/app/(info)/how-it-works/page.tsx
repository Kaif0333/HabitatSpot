import type { Metadata } from "next";
import { InfoPageShell } from "../_shell";

/**
 * How it works — the same three steps, told once per mode.
 *
 * Ticket HS-027 writes it.
 */
export const metadata: Metadata = {
  title: "How it works",
};

export default function Page() {
  return (
    <InfoPageShell
      overline={"How it works"}
      title={"Three steps, whichever mode you are in"}
      lead={"Find it, message the owner or employer on this site, agree between yourselves. We carry the message and hide the phone number until both sides want it shared. That is the whole product."}
      sections={[
        "Mode tabs: Stay, Buy, Jobs",
        "The three steps, per mode",
        "What we never do",
        "Start: go to the mode you came for",
      ]}
      checkpoint={"20 %"}
    />
  );
}
