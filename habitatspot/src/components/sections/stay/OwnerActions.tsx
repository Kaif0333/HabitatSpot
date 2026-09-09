import Link from "next/link";

import { Button } from "@/components/ui/button";
import { modePath } from "@/features/mode-registry";
import { getSession } from "@/server/auth/session";

import { OWNER_CHAT } from "./copy";
import { SignInOnTap } from "./SignInOnTap";

/**
 * The two things an account is actually needed for: Save, and Message.
 *
 * Plain English: this asks one question — is anybody signed in? — and it is the
 * only question on the whole page that has to be answered per visitor, which is
 * why it sits behind its own boundary with a placeholder of exactly its own
 * height. The rest of the page is built once and served to everybody.
 *
 *  - Nobody signed in: two ordinary buttons. Pressing one, and only pressing
 *    one, opens the short sign-in panel. Nothing is asked for on arrival.
 *  - Somebody signed in: no prompt at all, because there is nothing to ask for.
 *    One line and a way into the search.
 */
export async function StayOwnerActions() {
  const session = await getSession();

  if (!session) return <SignInOnTap />;

  return (
    <div className="flex flex-col gap-4">
      <p className="max-w-hs-prose text-base leading-[1.6] text-hs-ink-2">
        {OWNER_CHAT.actions.signedInBody}
      </p>
      <div>
        <Button nativeButton={false} render={<Link href={modePath.search("stay")} />} size="touch">
          {OWNER_CHAT.actions.signedInLink}
        </Button>
      </div>
    </div>
  );
}

/**
 * What stands in that block's place for the instant before the answer arrives:
 * two button-sized bars, so the section keeps its height and nothing moves.
 */
export function StayOwnerActionsSkeleton() {
  return (
    <div aria-hidden="true" className="flex flex-wrap gap-3">
      <span className="block h-hs-tap w-48 rounded-hs-control bg-hs-skeleton" />
      <span className="block h-hs-tap w-40 rounded-hs-control bg-hs-skeleton" />
    </div>
  );
}
