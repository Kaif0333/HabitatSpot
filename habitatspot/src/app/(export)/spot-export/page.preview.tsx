import type { Metadata } from "next";
import { SpotExportSheet } from "./SpotExportSheet";

export const metadata: Metadata = {
  title: "Spot export sheet",
  description: "Contact sheet that scripts/export-spot.mjs screenshots into public/spot.",
  robots: { index: false, follow: false },
};

export default function SpotExportPage() {
  return <SpotExportSheet />;
}
