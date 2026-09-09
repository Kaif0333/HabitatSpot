"use client";

import { useRef } from "react";

import { ChatBubbles } from "@/components/visuals/svg/ChatBubbles";
import { gsap, gsapTargets, useSceneGSAP } from "@/lib/gsap";
import { MOTION_DISTANCE } from "@/lib/motion";

import { OWNER_CHAT } from "./copy";
import { useAtLeast } from "./useAtLeast";

/**
 * The sample exchange between a seeker and an owner.
 *
 * Plain English: two real messages, written the way people actually write them,
 * with no price in either of them — a made-up rent on the front page would be a
 * made-up number on the front page.
 *
 * They arrive ONCE, one after the other, with a beat between them, as though
 * they were being typed while you watch. They never replay: scroll away and
 * back and the conversation is simply there. Both sentences are in the page the
 * server sent, so with scripting switched off, or while the page is still
 * arriving, the whole exchange is readable — the code only decides how it turns
 * up. With "reduce motion" on, nothing moves and nothing is missing.
 *
 * The two clay bubbles under the messages are the approved gallery drawing,
 * used exactly as it is, beside the one line that says what happens to a phone
 * number typed into either message. The drawing is small on a phone — it is a
 * footnote's illustration, not a hero — and a little larger from a tablet up,
 * and the line beside it always has the room it needs, so the two never sit
 * on top of each other.
 */

/** The drawing's size in pixels, on a phone and from a tablet up. */
const DRAWING = { phone: 72, wide: 112 } as const;

export function ChatScene() {
  const root = useRef<HTMLDivElement>(null);
  const wide = useAtLeast("md");

  useSceneGSAP(
    ({ tokens, still }) => {
      const host = root.current;
      if (!host || still) return;

      const lines = gsapTargets(Array.from(host.querySelectorAll<HTMLElement>("[data-chat-line]")));
      if (!lines.length) return;

      gsap.fromTo(
        lines,
        { opacity: 0, y: MOTION_DISTANCE.md },
        {
          opacity: 1,
          y: 0,
          duration: tokens.slow,
          ease: "power3.out",
          // A whole step between the two, so the second reads as a reply rather
          // than as the other half of one block arriving.
          stagger: tokens.slow,
          scrollTrigger: { trigger: host, start: "top 80%", once: true },
        },
      );
    },
    { scope: root },
  );

  return (
    <div ref={root} className="flex flex-col gap-6">
      <ul className="flex flex-col gap-4">
        {OWNER_CHAT.messages.map((message) => (
          <li
            key={message.who}
            data-chat-line
            className={
              message.from === "owner"
                ? "max-w-[34ch] self-start rounded-hs-card border border-hs-line bg-hs-surface px-5 py-4 shadow-hs-rest"
                : "max-w-[34ch] self-end rounded-hs-card bg-hs-accent-soft px-5 py-4"
            }
          >
            <p className="text-[13px] leading-[1.45] font-medium tracking-[0.01em] text-hs-muted uppercase">
              {message.who}
            </p>
            <p className="mt-1 text-base leading-[1.6] text-hs-ink">{message.body}</p>
          </li>
        ))}
      </ul>

      {/* The drawing keeps its size and the line takes the rest of the row:
          on a 390px phone that is the difference between a caption and a
          collision. */}
      <div className="flex items-start gap-4">
        <div className="shrink-0">
          <ChatBubbles size={wide ? DRAWING.wide : DRAWING.phone} />
        </div>
        <p className="min-w-0 max-w-hs-prose flex-1 text-[13px] leading-[1.45] tracking-[0.01em] text-hs-muted">
          {OWNER_CHAT.maskedNote}
        </p>
      </div>
    </div>
  );
}

export default ChatScene;
