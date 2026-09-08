/**
 * The page shell the admin console uses until each screen's own ticket builds
 * it.
 *
 * Plain English: this is the back office, so it is the plainest frame on the
 * site — monospaced labels, tight rows, no decoration. Nothing here is ever seen
 * by a visitor.
 */
export type AdminPageShellProps = {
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

export function AdminPageShell({ overline, title, lead, sections, checkpoint }: AdminPageShellProps) {
  return (
    <article className="flex flex-col gap-8">
      <header className="flex max-w-hs-prose flex-col gap-3">
        <p className="font-mono text-xs uppercase tracking-[0.08em] text-hs-muted">{overline}</p>
        <h1 className="hs-display text-[22px] font-semibold leading-tight md:text-[28px]">{title}</h1>
        <p className="text-base leading-relaxed text-hs-ink-2">{lead}</p>
      </header>

      <section aria-labelledby="planned-sections" className="rounded-hs-card border border-hs-line bg-hs-surface">
        <h2
          id="planned-sections"
          className="border-b border-hs-line px-5 py-3 font-mono text-xs uppercase tracking-[0.08em] text-hs-muted"
        >
          What this screen will show
        </h2>
        <ul className="divide-y divide-hs-line">
          {sections.map((section) => (
            <li key={section} className="px-5 py-3 text-sm leading-snug">
              {section}
            </li>
          ))}
        </ul>
      </section>

      <p className="text-sm text-hs-muted">Built for the {checkpoint} checkpoint.</p>
    </article>
  );
}
