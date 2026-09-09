import type { Metadata } from "next"
import { notFound } from "next/navigation"

import { PrimitivesSheet } from "./PrimitivesSheet"

/**
 * The primitive sheet.
 *
 * Plain English: this page draws every borrowed-and-restyled control we have —
 * button, text box, long text box, select, tick box, switch, and the Field
 * wrapper that joins each one to its label and its error — six times over:
 * once for each of the three modes, in both the light and the dark theme.
 *
 * It is a workbench, not a page of the site. It is only served while the site
 * is running on a developer's machine, and it is never indexed.
 */

export const metadata: Metadata = {
  title: "Primitives",
  description: "Every restyled control, in three modes, light and dark.",
  robots: { index: false, follow: false },
}

export default function PrimitivesPage() {
  if (process.env.VERCEL_ENV === "production") notFound()

  return <PrimitivesSheet />
}
