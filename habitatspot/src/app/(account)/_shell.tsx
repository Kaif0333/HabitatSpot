/**
 * The page shell the account pages use until each one's own ticket builds it.
 *
 * Plain English: a narrow column, because everything in this part of the site
 * is either a short form or a list read top to bottom. The heading and the
 * frame are finished; the panel underneath says honestly what is still to come.
 */
export type AccountPageShellProps = {
  /** The small line above the heading. One or two words. */
  overline: string;
  /** The page's heading. */
  title: string;
  /** One honest sentence about what this page is for. */
  lead: string;
  /** The steps or rows this page will hold, from the site plan. */
  sections: readonly string[];
  /** Which checkpoint finishes it, e.g. "80 %". */
  checkpoint: string;
};

export function AccountPageShell({ overline, title, lead, sections, checkpoint }: AccountPageShellProps) {
  return (
    <article className="mx-auto flex w-full max-w-hs-prose flex-col gap-8">
      <header className="flex flex-col gap-3">
        <p className="text-xs font-medium uppercase tracking-[0.08em] text-hs-accent-ink">{overline}</p>
        <h1 className="hs-display text-[30px] font-semibold leading-[1.08] md:text-[44px]">{title}</h1>
        <p className="text-lg leading-relaxed text-hs-ink-2">{lead}</p>
      </header>

      <section
        aria-labelledby="planned-sections"
        className="rounded-hs-sheet border border-hs-line bg-hs-surface p-6 shadow-hs-rest md:p-8"
      >
        <h2 id="planned-sections" className="hs-display text-[22px] font-semibold leading-tight">
          What this page will hold
        </h2>
        <ul className="mt-4 flex flex-col gap-2.5">
          {sections.map((section) => (
            <li key={section} className="text-base leading-snug">
              {section}
            </li>
          ))}
        </ul>
        <p className="mt-6 border-t border-hs-line pt-4 text-sm text-hs-muted">
          Built for the {checkpoint} checkpoint.
        </p>
      </section>
    </article>
  );
}
