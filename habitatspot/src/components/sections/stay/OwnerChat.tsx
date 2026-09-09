import Image from "next/image";
import { Suspense } from "react";

import { SectionHead } from "@/components/sections/SectionHead";

import { ChatScene } from "./ChatScene";
import { OWNER_CHAT } from "./copy";
import { StayOwnerActions, StayOwnerActionsSkeleton } from "./OwnerActions";

/**
 * "You talk to the owner. Nobody stands in between."
 *
 * Plain English: the one idea here is the promise the whole business rests on —
 * there is no broker, no fee and no site-visit charge, and the conversation
 * happens on this site with both people's contact details hidden until the
 * owner chooses otherwise.
 *
 * The section is built as a photograph and a conversation side by side: the
 * photograph is the moment the keys change hands, and the conversation is what
 * gets you there. It is the only section on the page with a photograph of
 * people in it, so it cannot be confused with any of the others.
 */
export function StayOwnerChat() {
  const headingId = "stay-owner-chat";

  return (
    <section aria-labelledby={headingId}>
      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)] lg:items-start lg:gap-16">
        <div className="flex flex-col gap-10">
          <SectionHead
            overline={OWNER_CHAT.overline}
            heading={OWNER_CHAT.heading}
            lead={OWNER_CHAT.lead}
            headingId={headingId}
          />

          <ChatScene />

          <div className="flex flex-col gap-5">
            <h3 className="text-xs leading-[1.3] font-medium tracking-[0.08em] text-hs-muted uppercase">
              {OWNER_CHAT.actions.heading}
            </h3>
            {/* The one thing on this page that depends on who is asking. It has
                a placeholder of its own height, so the section never jumps. */}
            <Suspense fallback={<StayOwnerActionsSkeleton />}>
              <StayOwnerActions />
            </Suspense>
          </div>
        </div>

        <div className="relative aspect-[3/4] w-full overflow-hidden rounded-hs-card bg-hs-ground-2">
          <Image
            src="/assets/stay/lifestyle/stay-owner-handover-3x4.webp"
            alt={OWNER_CHAT.photoAlt}
            fill
            sizes="(min-width: 1024px) 40vw, 100vw"
            className="object-cover"
            draggable={false}
          />
        </div>
      </div>
    </section>
  );
}

export default StayOwnerChat;
