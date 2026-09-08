import { z } from "zod";

import { isConfigured, readSetting, refuseUnconfigured, requireSettings } from "./config";
import { fetchUpstreamJson, upstreamUrl } from "./http";

/**
 * Email: the one way HabitatSpot sends a message to somebody.
 *
 * Plain English: no page, job or form calls the email company. They call
 * `getEmailService().send(...)`. That single doorway is what makes swapping the
 * email company one file's work, and it is also where the two rules that
 * matter are enforced in one place:
 *
 *  · **What we never send.** Chat text, phone numbers, exact addresses,
 *    payment ids, raw search text and free-text report reasons never go into an
 *    email. Email leaves our building; those things do not.
 *  · **One person per message.** We never put two people's addresses on one
 *    email, because that would show each of them the other's address.
 *
 * The company is Resend, in the European Union (Ireland). See the register in
 * `./registry.ts` for the region and the monthly cost.
 */

/** Where the email company takes messages. Fixed; it is not a setting. */
const RESEND_ENDPOINT = "https://api.resend.com";

/** One message we owe somebody. */
export type EmailMessage = {
  /** Exactly one recipient. */
  to: string;
  subject: string;
  /** The plain-text version. Always written; some people never see the HTML one. */
  text: string;
  /** The formatted version. Optional. */
  html?: string;
  /** Where a reply goes, when it should not be the usual address. */
  replyTo?: string;
};

/** What came back after a message was accepted. */
export type SentEmail = {
  /** The company's own id for the message, kept so a bounce can be traced. */
  id: string;
};

/** The whole of what the rest of the project may do with email. */
export type EmailService = {
  /** True when the settings are in place and `send` will really try. */
  readonly ready: boolean;
  send(message: EmailMessage): Promise<SentEmail>;
};

const messageSchema = z.object({
  to: z.email("An email address is needed to send to."),
  subject: z.string().trim().min(1, "An email needs a subject.").max(200),
  text: z.string().trim().min(1, "An email needs a body.").max(50_000),
  html: z.string().max(200_000).optional(),
  replyTo: z.email().optional(),
});

/** The live one. Only ever reached through `getEmailService()`. */
function liveEmailService(): EmailService {
  return {
    ready: true,
    async send(message) {
      const clean = messageSchema.parse(message);
      const settings = requireSettings("email");

      const answer = await fetchUpstreamJson<{ id?: string }>({
        service: "email",
        url: upstreamUrl("email", RESEND_ENDPOINT, "emails"),
        method: "POST",
        headers: { authorization: `Bearer ${settings.RESEND_API_KEY}` },
        json: {
          from: settings.EMAIL_FROM,
          // An array of exactly one, so nobody can ever see anybody else here.
          to: [clean.to],
          subject: clean.subject,
          text: clean.text,
          ...(clean.html ? { html: clean.html } : {}),
          ...(clean.replyTo ?? readSetting("EMAIL_REPLY_TO")
            ? { reply_to: clean.replyTo ?? readSetting("EMAIL_REPLY_TO") }
            : {}),
        },
      });

      if (!answer.id) {
        throw new Error("The email company accepted the message but did not say which one it was.");
      }
      return { id: answer.id };
    },
  };
}

/** The stub. Every method refuses, by name, and says what to set. */
function stubEmailService(): EmailService {
  return {
    ready: false,
    async send() {
      refuseUnconfigured("email");
    },
  };
}

/**
 * The email service, live if it is set up and a loud stub if it is not.
 *
 * A caller can always get the object; it only fails at the moment it is used,
 * with a message naming the missing setting.
 */
export function getEmailService(): EmailService {
  return isConfigured("email") ? liveEmailService() : stubEmailService();
}
