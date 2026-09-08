import Link from "next/link";

import { href } from "@/lib/href";

import { readConsentState } from "./server";

/**
 * "Your privacy choices" — the footer link visitors in the United States must
 * be able to find.
 *
 * Plain English: honouring the browser's "do not sell or share" signal is the
 * right thing to do, and in the United States it is not enough on its own.
 * There must also be a link, in an obvious place, that a person can click to
 * reach their choices. This is that link. It appears only for visitors we
 * treat as being in the United States, and it is deliberately worded the way
 * American privacy law expects rather than in our own house style.
 *
 * It is shown whether or not somebody is signed in. A signed-out visitor has
 * nothing stored for them, and the page it leads to says exactly that.
 *
 * How to use it: drop `<PrivacyChoicesLink />` into the footer, inside a
 * `<Suspense fallback={null}>` boundary — it reads the request's region, so it
 * cannot be part of the pre-built shell.
 */

/** Where the link goes. Exported so the footer can match its own link style. */
export const PRIVACY_CHOICES_HREF = href("/legal/cookies", { hash: "your-choices" });

/** The wording. American privacy law expects this phrase, so we do not reword it. */
export const PRIVACY_CHOICES_LABEL = "Your privacy choices";

export async function PrivacyChoicesLink({ className }: { className?: string }) {
  const decision = await readConsentState();

  if (!decision.privacyChoicesLink) return null;

  return (
    <Link
      href={PRIVACY_CHOICES_HREF}
      className={
        className ??
        "rounded-hs-bar text-hs-ink-2 underline underline-offset-4 hover:text-hs-accent-ink focus-visible:hs-focus-ring"
      }
    >
      {PRIVACY_CHOICES_LABEL}
    </Link>
  );
}
