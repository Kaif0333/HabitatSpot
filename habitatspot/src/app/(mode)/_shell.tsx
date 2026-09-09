/**
 * The page shell every Stay / Buy / Jobs page uses until its own ticket builds
 * it out.
 *
 * Plain English: the address, the frame, the colours and the heading are real
 * and finished. What is not built yet is said plainly — which sections the page
 * will hold, and at which checkpoint it arrives — so nobody has to guess whether
 * a page is broken or simply not its turn yet.
 *
 * The header, footer and docked mode toggle around it are real and finished
 * (ticket HS-017): they come from the group layout one folder up, so this file
 * is only ever the middle of the page. Each page's own ticket replaces this
 * block with the sections listed in it and deletes nothing else.
 */
export type ModePageShellProps = {
  /** The small line above the heading. One or two words. */
  overline: string;
  /** The page's heading. */
  title: string;
  /** One honest sentence about what this page is for. */
  lead: string;
  /** The sections this page will hold, from the site plan. */
  sections: readonly string[];
  /** Which checkpoint finishes it, e.g. "50 %". */
  checkpoint: string;
};

export function ModePageShell({ overline, title, lead, sections, checkpoint }: ModePageShellProps) {
  return (
    <article className="flex flex-col gap-10">
      <header className="flex max-w-hs-prose flex-col gap-4">
        <p className="text-xs font-medium uppercase tracking-[0.08em] text-hs-accent-ink">{overline}</p>
        <h1 className="hs-display text-[30px] font-semibold leading-[1.08] md:text-[44px]">{title}</h1>
        <p className="text-lg leading-relaxed text-hs-ink-2 md:text-xl">{lead}</p>
      </header>

      <section
        aria-labelledby="planned-sections"
        className="max-w-hs-prose rounded-hs-card border border-hs-line bg-hs-surface p-6 shadow-hs-rest md:p-8"
      >
        <h2 id="planned-sections" className="hs-display text-[22px] font-semibold leading-tight md:text-[28px]">
          What goes on this page
        </h2>
        <ol className="mt-5 flex flex-col gap-3">
          {sections.map((section, index) => (
            <li key={section} className="flex items-baseline gap-3 text-base leading-snug">
              <span className="hs-tabular w-6 shrink-0 font-mono text-sm text-hs-muted">
                {String(index + 1).padStart(2, "0")}
              </span>
              {section}
            </li>
          ))}
        </ol>
        <p className="mt-6 border-t border-hs-line pt-5 text-sm text-hs-muted">
          Built for the {checkpoint} checkpoint. Until then this address answers with the finished frame and this
          list, so a link to it is never a dead end.
        </p>
      </section>
    </article>
  );
}
