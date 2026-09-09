import Link from "next/link";

import { href } from "@/lib/href";

/**
 * The row of links that sits under the heading on every page of the Trust &
 * Safety Centre.
 *
 * Plain English: somebody who lands here is usually in the wrong place for what
 * they need — they open the centre when they want the report form, or the
 * report form when they want to follow a complaint they already made. Four
 * links, always in the same order, mean nobody ever has to go back and start
 * again. The page you are on is named but not a link, so the row also says
 * where you are.
 */

type TrustPage = "centre" | "report" | "grievance" | "tracker";

const LINKS = [
  { page: "centre" as const, label: "Trust & Safety", path: "/trust" as const },
  { page: "report" as const, label: "Report something", path: "/trust/report" as const },
  { page: "grievance" as const, label: "Grievance desk", path: "/trust/grievance" as const },
];

export function TrustNav({ current }: { current: TrustPage }) {
  return (
    <nav aria-label="Trust and Safety Centre pages" className="flex flex-wrap items-center gap-2 pt-2">
      {LINKS.map((link) =>
        link.page === current ? (
          <span
            key={link.page}
            aria-current="page"
            className="inline-flex min-h-hs-tap items-center rounded-hs-pill bg-hs-accent-soft px-4 text-[14px] font-medium text-hs-accent-ink"
          >
            {link.label}
          </span>
        ) : (
          <Link
            key={link.page}
            href={href(link.path)}
            className="inline-flex min-h-hs-tap items-center rounded-hs-pill border border-hs-line px-4 text-[14px] text-hs-ink-2 transition-[color,border-color] hs-dur-fast ease-hs-out hover:border-hs-accent hover:text-hs-accent-ink focus-visible:hs-focus-ring motion-reduce:transition-none"
          >
            {link.label}
          </Link>
        ),
      )}
    </nav>
  );
}
