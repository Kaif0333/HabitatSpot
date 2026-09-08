import type { Metadata } from "next";
import { InfoPageShell } from "../_shell";

/**
 * The region sheet, as a page you can link to.
 *
 * Plain English: country, currency, units and language normally open as a sheet
 * from the header. This address is the same thing as a full page, so it can be
 * linked to from an email or a help article. Ticket HS-013 builds it.
 */
export const metadata: Metadata = {
  title: "Country, currency and units",
  robots: { index: false, follow: false },
};

export default function Page() {
  return (
    <InfoPageShell
      overline={"Region"}
      title={"Where are you looking?"}
      lead={"The country decides the currency prices are shown in, the units land is measured in, and which legal text applies. It is guessed from where the request comes from and never forced — whatever you choose here wins."}
      sections={[
        "Country picker",
        "Currency prices are shown in",
        "Units: square feet, square metres, acres, hectares",
        "Language: English at launch, the control exists from day one",
      ]}
      checkpoint={"20 %"}
    />
  );
}
