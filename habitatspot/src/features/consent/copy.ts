/**
 * The words on the consent bar, and the shape of its three buttons.
 *
 * Kept apart from the component on purpose, for two reasons. The wording is
 * a legal surface and it should be readable in one short file rather than
 * hunted for inside markup; and the rule that **Accept, Reject and Choose are
 * visually equal** becomes something a test can prove, because all three take
 * their look from the one object below and there is no second place to put a
 * "make this one bigger" class.
 */

import type { ConsentDecision } from "./policy";

/** The three answers, in the order they appear. */
export const CONSENT_ACTIONS = [
  {
    id: "accept",
    label: "Accept",
    /** What a screen reader says, where the label alone is too terse. */
    hint: "Turn product analytics on",
  },
  {
    id: "reject",
    label: "Reject",
    hint: "Turn product analytics off",
  },
  {
    id: "choose",
    label: "Choose",
    hint: "See each item and decide",
  },
] as const;

export type ConsentActionId = (typeof CONSENT_ACTIONS)[number]["id"];

/**
 * The one look all three buttons take.
 *
 * Rejecting must be exactly as easy as accepting, so there is no primary
 * button here and no quiet "manage" link hiding in a corner: one variant, one
 * size, one width rule, applied to all three by spreading this object.
 */
export const CONSENT_ACTION_STYLE = {
  variant: "outline",
  size: "touch",
  className: "flex-1 justify-center",
} as const;

/** The heading and the paragraph, for one decision. */
export type ConsentWording = {
  readonly title: string;
  readonly body: string;
};

/**
 * What the bar says.
 *
 * Three states and no more: the opt-in question, the short notice, and the
 * notice shown to somebody whose browser has already answered for them.
 */
export function consentWording(decision: ConsentDecision): ConsentWording {
  if (decision.browserSignalHonoured) {
    return {
      title: "Your browser asked us not to sell or share",
      body:
        "We have honoured that: product analytics is off, so nothing about which features you use is being recorded. We have never sold or shared anybody's information, and we have no advertising. You can still turn analytics on if you would like to help us improve the site.",
    };
  }

  if (decision.surface === "ask") {
    return {
      title: "Before we count anything",
      body:
        "HabitatSpot works without measuring you, and that is how it stays until you answer. With your permission we would record which features you use — on our own servers, against your account, never shared and never sold. Your messages, your searches, your phone number and your address are never recorded, whatever you choose.",
    };
  }

  return {
    title: "We count which features you use",
    body:
      "On our own servers, against your account, never shared and never sold. It tells us what is confusing and nothing else: your messages, your searches, your phone number and your address are never recorded. Turning it off takes one tap and stops the counting at once.",
  };
}

/** The line under the buttons. Short, and it names where to change this later. */
export const CONSENT_FOOTNOTE =
  "You can change this whenever you like in your privacy settings.";

/** What the bar says while the answer is being saved, and if it will not save. */
export const CONSENT_SAVING = "Saving your choice…";
export const CONSENT_SAVE_FAILED =
  "That did not save. Please try again, and nothing was recorded in the meantime.";
