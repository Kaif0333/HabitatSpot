import { isRateLimited } from "@/server/rules/limits";
import { submitReport } from "@/server/tickets/intake";
import { extractTargetId } from "@/server/tickets/target";

import {
  backTo,
  honeypotTripped,
  isSameOrigin,
  readBody,
  resolveAsker,
  ticketGateway,
  wantsData,
} from "../_shared";

/**
 * Filing a report.
 *
 * Plain English: this is the door the report form posts to. It works for
 * somebody signed in and for somebody who is not, and it works with scripting
 * switched off — a plain form post lands here and the browser is sent straight
 * to the tracker page with the new reference in the address.
 *
 * The order below is the whole safety story, and it does not change:
 *
 *   1. is this coming from one of our own pages;
 *   2. is the invisible field empty, which only a script fills in;
 *   3. who is asking — an account, or the anonymous path, chosen by name;
 *   4. the rate limit, spent inside `submitReport` before any work happens;
 *   5. the bot check;
 *   6. the write, and then the acknowledgement email.
 *
 * What the answer never says: whether the thing being reported exists. A report
 * about something that is not there is taken exactly like any other, so this
 * route cannot be used to find out what is on the site.
 */
export async function POST(request: Request) {
  const body = await readBody(request);
  const asJson = wantsData(request);
  const backToForm = (problem: string) =>
    backTo(request, "/trust/report", {
      problem,
      subject: body.subject ?? "",
      category: body.category ?? "",
      target: body.target ?? "",
    });

  if (!isSameOrigin(request)) {
    return asJson
      ? Response.json({ ok: false, message: "Send this from the report page." }, { status: 403 })
      : backToForm("origin");
  }

  // A filled-in honeypot writes nothing at all, and says nothing about why.
  // A script that is told it failed simply tries again differently, so it is
  // told the ordinary thing instead.
  if (honeypotTripped(body)) {
    return asJson
      ? Response.json({ ok: true, reference: null, quiet: true })
      : backTo(request, "/trust/report", { sent: "1" });
  }

  // Read the identifier out of whatever was pasted before spending anybody's
  // allowance. Somebody who mistypes an address should not use up their one
  // report about that thing for the next thirty days.
  const targetId = extractTargetId(body.target);
  if (!targetId) {
    return asJson
      ? Response.json(
          {
            ok: false,
            message:
              "We could not tell which listing that is. Paste the whole web address, or use the Report control on the item itself.",
          },
          { status: 400 },
        )
      : backToForm("target");
  }

  const asker = await resolveAsker();

  const outcome = await submitReport({
    gateway: ticketGateway(asker.caller),
    accountId: asker.accountId,
    addressKey: asker.addressKey,
    regionClass: asker.regionClass,
    botToken: body["cf-turnstile-response"] ?? null,
    subject: body.subject ?? "",
    category: body.category ?? "",
    targetId,
    detail: body.detail?.trim() ? body.detail : undefined,
    email: body.email?.trim() ? body.email : undefined,
  });

  if (isRateLimited(outcome)) {
    // `report_submit` breaches quietly: somebody reporting the same thing twice
    // is told we already have it, not that they have hit a limit.
    return asJson
      ? Response.json({ ok: false, message: outcome.message }, { status: 429 })
      : backToForm("limit");
  }

  if (!outcome.ok) {
    return asJson
      ? Response.json({ ok: false, message: outcome.message }, { status: 400 })
      : backToForm(outcome.reason);
  }

  if (asJson) {
    return Response.json({
      ok: true,
      reference: outcome.reference,
      track: `/trust/grievance/${outcome.reference}`,
      emailSent: outcome.emailSent,
      resolveHours: outcome.clock.resolveHours,
    });
  }

  return backTo(request, `/trust/grievance/${outcome.reference}`, { new: "1" });
}
