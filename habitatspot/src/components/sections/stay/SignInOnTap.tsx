"use client";

import Link from "next/link";
import { useId, useRef, useState } from "react";
import { BookmarkIcon, MessageSquareIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { href } from "@/lib/href";

import { OWNER_CHAT } from "./copy";

/**
 * "Save" and "Message the owner", for somebody who is not signed in.
 *
 * Plain English: the whole Stay page is public. Nobody is asked to sign in to
 * read it, to search it or to look at a room. The account is only needed for
 * the two things that belong to a person — sending a message and keeping a room
 * — and this is the moment it is asked for: on the tap, and not before.
 *
 * So there is no banner, no wall and no pop-up on arrival. The two buttons are
 * ordinary buttons; pressing one opens a short panel underneath that says why
 * an account is wanted and offers the two ways in. Pressing it again closes it.
 * Somebody using a keyboard is taken into the panel when it opens and put back
 * on the button when it closes, so they never lose their place.
 */
export function SignInOnTap() {
  const copy = OWNER_CHAT.actions;
  const panelId = useId();
  const [asking, setAsking] = useState<null | "message" | "save">(null);
  const messageRef = useRef<HTMLButtonElement>(null);
  const saveRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  const ask = (which: "message" | "save") => {
    if (asking === which) {
      close();
      return;
    }
    setAsking(which);
    // The panel is what the person just asked for, so that is where they are
    // taken. The panel is focusable for exactly this reason.
    requestAnimationFrame(() => panelRef.current?.focus());
  };

  const close = () => {
    const back = asking === "save" ? saveRef.current : messageRef.current;
    setAsking(null);
    back?.focus();
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap gap-3">
        <Button
          ref={messageRef}
          type="button"
          size="touch"
          aria-expanded={asking === "message"}
          aria-controls={asking === "message" ? panelId : undefined}
          onClick={() => ask("message")}
        >
          <MessageSquareIcon data-icon="inline-start" aria-hidden="true" />
          {copy.message}
        </Button>
        <Button
          ref={saveRef}
          type="button"
          variant="outline"
          size="touch"
          aria-expanded={asking === "save"}
          aria-controls={asking === "save" ? panelId : undefined}
          onClick={() => ask("save")}
        >
          <BookmarkIcon data-icon="inline-start" aria-hidden="true" />
          {copy.save}
        </Button>
      </div>

      {asking ? (
        <div
          id={panelId}
          ref={panelRef}
          tabIndex={-1}
          className="flex max-w-hs-prose flex-col gap-4 rounded-hs-card border border-hs-line bg-hs-surface p-5 shadow-hs-rest focus-visible:hs-focus-ring"
        >
          <div className="flex flex-col gap-2">
            <p className="hs-display text-[19px] leading-[1.25] font-semibold text-hs-ink">
              {copy.promptTitle}
            </p>
            <p className="text-base leading-[1.6] text-hs-ink-2">{copy.promptBody}</p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Button
              nativeButton={false}
              render={<Link href={href("/login", { query: { next: "/stay" } })} />}
              size="touch"
            >
              {copy.logIn}
            </Button>
            <Button
              nativeButton={false}
              render={<Link href={href("/signup", { query: { next: "/stay" } })} />}
              variant="outline"
              size="touch"
            >
              {copy.signUp}
            </Button>
            <Button type="button" variant="ghost" size="touch" onClick={close}>
              {copy.dismiss}
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export default SignInOnTap;
