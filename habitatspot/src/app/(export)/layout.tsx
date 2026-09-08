import type { Metadata } from "next";

/**
 * The export workbench — the visual gallery, the token sheet and the three
 * export sheets the icon, splash and share-image scripts screenshot.
 *
 * Plain English: these are tools, not pages of the site. Each one draws its own
 * frame, so this layout adds nothing to the screen; all it does is keep the
 * whole group out of search results in one place.
 */
export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default function ExportLayout({ children }: LayoutProps<"/">) {
  return <>{children}</>;
}
