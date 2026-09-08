/**
 * The page shell the owner and employer console uses until each screen's own
 * ticket builds it.
 *
 * Plain English: a working tool, so the frame is denser than the public pages —
 * a small label, a plain heading, one sentence, then the list of what the screen
 * will show.
 */
export type ConsolePageShellProps = {
  /** The small line above the heading. One or two words. */
  overline: string;
  /** The page's heading. */
  title: string;
  /** One honest sentence about what this screen is for. */
  lead: string;
  /** The blocks this screen will show, from the site plan. */
  sections: readonly string[];
  /** Which checkpoint finishes it, e.g. "80 %". */
  checkpoint: string;
};

export function ConsolePageShell({ overline, title, lead, sections, checkpoint }: ConsolePageShellProps) {
  return (
    <article className="flex flex-col gap-8">
      <header className="flex max-w-hs-prose flex-col gap-3">
        <p className="text-xs font-medium uppercase tracking-[0.08em] text-hs-accent-ink">{overline}</p>
        <h1 className="hs-display text-[22px] font-semibold leading-tight md:text-[28px]">{title}</h1>
        <p className="text-base leading-relaxed text-hs-ink-2">{lead}</p>
      </header>

      <section aria-labelledby="planned-sections">
        <h2 id="planned-sections" className="text-xs font-medium uppercase tracking-[0.08em] text-hs-muted">
          What this screen will show
        </h2>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {sections.map((section) => (
            <li
              key={section}
              className="rounded-hs-card border border-hs-line bg-hs-surface px-5 py-4 text-base leading-snug shadow-hs-rest"
            >
              {section}
            </li>
          ))}
        </ul>
        <p className="mt-6 text-sm text-hs-muted">Built for the {checkpoint} checkpoint.</p>
      </section>
    </article>
  );
}
