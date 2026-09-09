/**
 * The heading block a marketing section opens with.
 *
 * Plain English: three pieces, and any of them can be left out — a small word
 * above (the overline), the section's one heading, and one paragraph under it.
 * It exists so the type scale in the design brief is written down once instead
 * of being retyped by six sections.
 *
 * Two rules it keeps:
 *  - Everything aligns to the START of the line, never centred. Only the error
 *    screens and the empty states centre, and only the front door does it for
 *    a headline. Start and end are used instead of left and right so a
 *    right-to-left language can be switched on later without a rebuild.
 *  - One idea per section, so there is one heading and at most one paragraph.
 *    If a section needs a second paragraph it is probably two sections.
 */

export type SectionHeadProps = {
  /** The small word above the heading. At most one per section, never on a card. */
  overline?: string;
  /** The section's heading. */
  heading: string;
  /** The single paragraph under it. */
  lead?: string;
  /** Ties the heading to its `<section aria-labelledby>`. */
  headingId: string;
  /** Extra classes for the block — spacing and width only. */
  className?: string;
};

export function SectionHead({ overline, heading, lead, headingId, className = "" }: SectionHeadProps) {
  return (
    <div className={`flex flex-col gap-3 md:gap-4 ${className}`}>
      {overline ? (
        <p className="text-xs leading-[1.3] font-medium tracking-[0.08em] text-hs-accent-ink uppercase">
          {overline}
        </p>
      ) : null}
      <h2
        id={headingId}
        className="hs-display max-w-[20ch] text-[30px] leading-[1.08] font-semibold text-hs-ink md:text-[44px]"
      >
        {heading}
      </h2>
      {lead ? (
        <p className="max-w-hs-prose text-lg leading-[1.5] text-hs-ink-2 md:text-xl">{lead}</p>
      ) : null}
    </div>
  );
}
