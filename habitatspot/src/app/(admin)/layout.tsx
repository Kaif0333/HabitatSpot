import type { Metadata } from "next";

/**
 * The admin console — ours, never a visitor's.
 *
 * Plain English: the moderation queue, reports, trust scores, spotlight cycles,
 * subscriptions, users, configuration and the audit log. The whole group is
 * kept out of search results here, in one place.
 */
export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: LayoutProps<"/">) {
  return (
    <main id="main" className="mx-auto w-full max-w-hs-wide flex-1 px-hs-gutter py-hs-section">{children}</main>
  );
}
