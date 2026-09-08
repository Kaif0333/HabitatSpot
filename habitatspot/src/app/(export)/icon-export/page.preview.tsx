import type { Metadata } from "next";
import { IconExportSheet } from "./IconExportSheet";

export const metadata: Metadata = {
  title: "Icon export sheet",
  description: "Contact sheet that scripts/export-icons.mjs screenshots into public/icons and public/splash.",
  robots: { index: false, follow: false },
};

export default function IconExportPage() {
  return <IconExportSheet />;
}
