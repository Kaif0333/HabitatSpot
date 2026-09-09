import { SectionHead } from "@/components/sections/SectionHead";
import { RoundBadge } from "@/components/visuals/svg/Badges";
import { OWNER_VS_AGENT } from "./copy";

/**
 * Section 5 — "the owner first, an agent only if you ask".
 *
 * Two panels, and they are deliberately not a matched pair: the owner sits on
 * the page surface with a full-size badge and the room to explain itself, the
 * agent sits quietly on the page ground beside it. That difference is the
 * point of the section — an agent is allowed here and is labelled here, but
 * the search does not put one in front of you unless you ask.
 *
 * Nothing in this section moves. It is a statement about who you are talking
 * to, and a statement that has to fade in is a statement somebody can scroll
 * past before it arrives.
 */

export function BuyOwnerVsAgent({ headingId }: { headingId: string }) {
  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-8 md:gap-10">
      <SectionHead
        overline={OWNER_VS_AGENT.overline}
        heading={OWNER_VS_AGENT.heading}
        lead={OWNER_VS_AGENT.lead}
        headingId={headingId}
      />

      <div className="grid gap-4 md:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] md:gap-6">
        {/* The one you get by default. */}
        <article className="flex flex-col gap-5 rounded-hs-card border border-hs-line bg-hs-surface p-5 shadow-hs-rest md:p-8">
          <div className="flex items-center gap-4">
            <RoundBadge kind="owner" size={72} label="Direct Owner badge" />
            <div className="flex flex-col gap-1">
              <h3 className="hs-display text-[22px] leading-[1.2] font-semibold text-hs-ink md:text-[28px]">
                {OWNER_VS_AGENT.owner.title}
              </h3>
              <p className="text-[13px] leading-[1.45] tracking-[0.01em] text-hs-accent-ink">
                {OWNER_VS_AGENT.owner.declared}
              </p>
            </div>
          </div>
          <p className="max-w-hs-prose text-base leading-[1.6] text-hs-ink-2">
            {OWNER_VS_AGENT.owner.body}
          </p>
        </article>

        {/* The one you have to ask for. */}
        <article className="flex flex-col gap-5 rounded-hs-card border border-hs-line bg-hs-ground-2 p-5 md:p-8">
          <div className="flex items-center gap-4">
            <RoundBadge kind="agent" size={56} label="Registered agent badge" />
            <div className="flex flex-col gap-1">
              <h3 className="hs-display text-[19px] leading-[1.2] font-semibold text-hs-ink md:text-[22px]">
                {OWNER_VS_AGENT.agent.title}
              </h3>
              <p className="text-[13px] leading-[1.45] tracking-[0.01em] text-hs-muted">
                {OWNER_VS_AGENT.agent.declared}
              </p>
            </div>
          </div>
          <p className="max-w-hs-prose text-[15px] leading-[1.6] text-hs-ink-2">
            {OWNER_VS_AGENT.agent.body}
          </p>
        </article>
      </div>

      {/* The rule runs the full width of the pair above it; the sentence
          itself keeps to a reading width. */}
      <div className="border-t border-hs-line pt-5">
        <p className="max-w-hs-prose text-[15px] leading-[1.6] text-hs-ink-2">
          {OWNER_VS_AGENT.footnote}
        </p>
      </div>
    </section>
  );
}
