import { z } from "zod";

import { isConfigured, readSetting, refuseUnconfigured, requireSettings } from "./config";
import { fetchUpstreamJson, upstreamUrl } from "./http";

/**
 * The invisible check that a real person, not a script, is on the other end.
 *
 * Plain English: five actions get this check and nothing else does — signing
 * up, posting a listing, sending the first message in a conversation, reporting
 * something, and resetting a password (product specification §4.4). Once an
 * account has earned trust level 2 it is skipped entirely, because by then we
 * have better evidence than a puzzle.
 *
 * The company is Cloudflare, whose Turnstile check runs in the visitor's own
 * browser. That makes it the one outside service a visitor's browser reaches
 * on an ordinary journey, and it is named on the privacy page for exactly that
 * reason. The *confirming* half — proving the token the browser produced is
 * genuine — happens here, on our server, and is the only part in this file.
 */

/** Where the check is confirmed. Fixed; it is not a setting. */
const VERIFY_ENDPOINT = "https://challenges.cloudflare.com";

/** The five actions that get the check, so nobody has to guess the list. */
export const GUARDED_ACTIONS = [
  "sign-up",
  "post-listing",
  "first-message",
  "report",
  "password-reset",
] as const;

export type GuardedAction = (typeof GUARDED_ACTIONS)[number];

/** The answer: it was a person, or it was not and here is what to say. */
export type BotCheckResult =
  | { human: true }
  | { human: false; reason: "missing" | "invalid" | "expired" | "unavailable" };

/** The whole of what the rest of the project may do with the bot check. */
export type BotCheckService = {
  readonly ready: boolean;
  /** The key the widget in the browser needs. Public by design. */
  readonly siteKey: string | null;
  verify(token: string | null | undefined, action: GuardedAction): Promise<BotCheckResult>;
};

const answerSchema = z.object({
  success: z.boolean(),
  "error-codes": z.array(z.string()).default([]),
});

/** Turns their error words into one of ours, so a page never quotes theirs. */
function reasonFor(codes: string[]): "invalid" | "expired" {
  return codes.some((code) => code.includes("timeout") || code.includes("expired"))
    ? "expired"
    : "invalid";
}

/** The live one. */
function liveBotCheckService(): BotCheckService {
  return {
    ready: true,
    siteKey: readSetting("NEXT_PUBLIC_TURNSTILE_SITE_KEY") ?? null,

    async verify(token) {
      if (typeof token !== "string" || token.trim() === "") {
        return { human: false, reason: "missing" };
      }

      const settings = requireSettings("bot-check");

      try {
        const answer = answerSchema.parse(
          await fetchUpstreamJson<unknown>({
            service: "bot-check",
            url: upstreamUrl("bot-check", VERIFY_ENDPOINT, "turnstile/v0/siteverify"),
            method: "POST",
            json: { secret: settings.TURNSTILE_SECRET_KEY, response: token.trim() },
          }),
        );

        if (answer.success) return { human: true };
        return { human: false, reason: reasonFor(answer["error-codes"]) };
      } catch {
        // If the check itself is down we say so rather than pretending. The
        // caller decides: a sign-up may wait, a report never should — refusing
        // to take a report because a puzzle service is offline would be worse
        // than taking it.
        return { human: false, reason: "unavailable" };
      }
    },
  };
}

/** The stub. Refuses by name and says what to set. */
function stubBotCheckService(): BotCheckService {
  return {
    ready: false,
    siteKey: null,
    async verify() {
      refuseUnconfigured("bot-check");
    },
  };
}

/** The bot check, live if it is set up and a loud stub if it is not. */
export function getBotCheckService(): BotCheckService {
  return isConfigured("bot-check") ? liveBotCheckService() : stubBotCheckService();
}
