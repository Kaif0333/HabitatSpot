import { isRateLimited } from "@/server/rules/limits";
import { submitGrievance } from "@/server/tickets/intake";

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
 * Complaining to the grievance officer.
 *
 * The same door as a report, with one difference that matters: a grievance
 * keeps the sender's name and email, because a complaint nobody can answer is
 * not a complaint. A report does not keep an address at all — it is used once,
 * to send the reference, and then it is gone.
 *
 * Works with scripting switched off, because this is the page the law expects
 * anybody to be able to use.
 */
export async function POST(request: Request) {
  const body = await readBody(request);
  const asJson = wantsData(request);
  const backToForm = (problem: string) =>
    backTo(request, "/trust/grievance", { problem, category: body.category ?? "" });

  if (!isSameOrigin(request)) {
    return asJson
      ? Response.json({ ok: false, message: "Send this from the grievance page." }, { status: 403 })
      : backToForm("origin");
  }

  if (honeypotTripped(body)) {
    return asJson
      ? Response.json({ ok: true, reference: null, quiet: true })
      : backTo(request, "/trust/grievance", { sent: "1" });
  }

  const asker = await resolveAsker();

  const outcome = await submitGrievance({
    gateway: ticketGateway(asker.caller),
    accountId: asker.accountId,
    addressKey: asker.addressKey,
    regionClass: asker.regionClass,
    category: body.category ?? "",
    name: (body.name ?? "").trim(),
    email: (body.email ?? "").trim(),
    body: (body.body ?? "").trim(),
  });

  if (isRateLimited(outcome)) {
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
