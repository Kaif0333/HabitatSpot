"use client";

import Script from "next/script";

/**
 * The invisible bot check that sits on the report form.
 *
 * Plain English: reporting is one of the five actions the specification puts a
 * bot check on, because a form that writes a row and sends an email is exactly
 * what a script would like to find. The check is Cloudflare's, it runs in the
 * visitor's own browser, and it produces a token that our server confirms
 * before the report is written.
 *
 * Two things about it:
 *
 *  · **It renders nothing at all until the key is set.** The key arrives with
 *    the 50 % checkpoint (`src/server/services/registry.ts` says so), and until
 *    then this component is one `null` and no outside request. The server side
 *    is already written and already runs — see `src/server/tickets/intake.ts` —
 *    so the day the key lands, this works with no other change.
 *  · **A missing token never loses a report.** If the check cannot run — no
 *    key, no script, no Cloudflare — the report is taken anyway and a line goes
 *    into our own logs. Refusing to hear a complaint because a puzzle service is
 *    having a bad afternoon would be the worse mistake of the two.
 *
 * Note for whoever turns the key on: the content-security policy in
 * `src/proxy.ts` currently allows scripts and frames from our own domain only,
 * so Cloudflare's script is blocked until that file names it. The report form
 * keeps working throughout, without the check.
 */
export function BotCheck() {
  const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
  if (!siteKey) return null;

  return (
    <>
      <Script
        src="https://challenges.cloudflare.com/turnstile/v0/api.js"
        strategy="lazyOnload"
      />
      {/* Cloudflare writes the token into a hidden field named
          cf-turnstile-response inside this element, which is the field the
          route handler reads. */}
      <div
        className="cf-turnstile"
        data-sitekey={siteKey}
        data-action="report"
        data-size="flexible"
      />
    </>
  );
}
