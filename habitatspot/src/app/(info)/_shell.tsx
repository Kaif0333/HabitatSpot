/**
 * The page shell the information pages use until each one's own ticket writes
 * it properly.
 *
 * Plain English: the address, the frame, the colours and the heading are real
 * and finished. What is not written yet is said plainly — what the page will
 * contain, and at which checkpoint it arrives — so a link here is never a dead
 * end and nobody mistakes "not its turn yet" for "broken".
 *
 * The header and footer around it are real and finished (ticket HS-017) and
 * come from the group layout, so this file is only ever the middle of the page.
 */
export type InfoPageShellProps = {
  /** The small line above the heading. One or two words. */
  overline: string;
  /** The page's heading. */
  title: string;
  /** One honest sentence about what this page is for. */
  lead: string;
  /** What the page will contain, from the site plan. */
  sections: readonly string[];
  /** Which checkpoint finishes it, e.g. "20 %". */
  checkpoint: string;
};

export function InfoPageShell({ overline, title, lead, sections, checkpoint }: InfoPageShellProps) {
  return (
    <article className="flex max-w-hs-prose flex-col gap-10">
      <header className="flex flex-col gap-4">
        <p className="text-xs font-medium uppercase tracking-[0.08em] text-hs-accent-ink">{overline}</p>
        <h1 className="hs-display text-[30px] font-semibold leading-[1.08] md:text-[44px]">{title}</h1>
        <p className="text-lg leading-relaxed text-hs-ink-2 md:text-xl">{lead}</p>
      </header>

      <section aria-labelledby="planned-sections" className="border-s-2 border-hs-line ps-6">
        <h2 id="planned-sections" className="hs-display text-[22px] font-semibold leading-tight md:text-[28px]">
          What this page will say
        </h2>
        <ul className="mt-5 flex flex-col gap-3">
          {sections.map((section) => (
            <li key={section} className="text-base leading-snug">
              {section}
            </li>
          ))}
        </ul>
        <p className="mt-6 text-sm text-hs-muted">Written for the {checkpoint} checkpoint.</p>
      </section>
    </article>
  );
}
