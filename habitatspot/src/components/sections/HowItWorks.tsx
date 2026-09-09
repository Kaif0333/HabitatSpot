import { HowItWorksSteps } from "@/components/visuals/svg/HowItWorksSteps";
import type { Mode } from "@/features/mode-registry";
import { HOW_IT_WORKS_COPY } from "./copy";
import { SectionHead } from "./SectionHead";

/**
 * How it works — three steps, one line each.
 *
 * Plain English: the heading and the paragraph are written here; the three
 * numbered tiles underneath are the approved drawing from the gallery
 * (`shared-how-it-works-steps`). That drawing already knows what each mode's
 * three steps are called, draws itself, and holds its own movement — the
 * tiles lift in as the row reaches the screen and stop.
 *
 * Because the drawing owns its own movement, this section deliberately does
 * NOT wrap it in the shared reveal. Two animation tools on one element is how
 * an animation starts to stutter, and the project has one rule against it.
 */

export type HowItWorksProps = {
  mode: Mode;
  className?: string;
};

export function HowItWorks({ mode, className = "" }: HowItWorksProps) {
  const copy = HOW_IT_WORKS_COPY[mode];
  const headingId = `how-it-works-${mode}`;

  return (
    <section aria-labelledby={headingId} className={className}>
      <SectionHead heading={copy.heading} lead={copy.lead} headingId={headingId} />
      <div className="mt-10 md:mt-12">
        <HowItWorksSteps mode={mode} />
      </div>
    </section>
  );
}
