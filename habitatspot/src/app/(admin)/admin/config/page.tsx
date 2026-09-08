import type { Metadata } from "next";
import { AdminPageShell } from "../../_shell";

/**
 * The settings that are edited rather than deployed. Ticket HS-077 writes it.
 */
export const metadata: Metadata = {
  title: "Configuration",
};

export default function Page() {
  return (
    <AdminPageShell
      overline={"Admin"}
      title={"Configuration"}
      lead={"The lists the site runs on: countries, categories, landmarks, neighbourhood polygons, word lists, prices and feature switches. Changed here, never in a deployment."}
      sections={[
        "Countries and currencies",
        "Categories and landmarks",
        "Neighbourhood polygon editor",
        "Word lists",
        "Prices",
        "Feature switches",
      ]}
      checkpoint={"80 %"}
    />
  );
}
