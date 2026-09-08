import { createHmac, timingSafeEqual } from "node:crypto";

import { isConfigured, readSetting, refuseUnconfigured, requireSettings } from "./config";

/**
 * Payments — the one doorway to the payment company.
 *
 * Plain English: HabitatSpot never holds money between two users. The only
 * money that moves is somebody paying *us* for Premium or a Spotlight slot.
 * The company is Razorpay, in India, with UPI AutoPay for renewals.
 *
 * Two rules are worth reading twice, because they are what stops a forged
 * payment from turning into a free subscription:
 *
 *  1. What somebody has paid for is read **only** from our own subscription
 *     table, and that table is written **only** by the signed payment callback.
 *     A browser telling us "the payment worked" does nothing at all.
 *  2. The callback is trusted only after `verifyCallbackSignature()` below says
 *     the message really came from the payment company. Without the webhook
 *     secret set, nothing is trusted and the message is dropped.
 *
 * Everything except that signature check waits for stage S4, when money is
 * first taken. The interface is here now so that no page, between now and then,
 * ever calls the payment company itself.
 */

/** What a person is buying. */
export type PurchaseKind = "premium" | "spotlight";

/** A request to start a payment. Amounts are whole minor units — paise, cents. */
export type CheckoutRequest = {
  kind: PurchaseKind;
  /** The price in the smallest unit of the currency: 49900 is ₹499.00. */
  amountMinorUnits: number;
  /** Three letters, e.g. INR. */
  currency: string;
  /** Our own id for what is being bought, so the callback can be matched up. */
  reference: string;
};

/** What the checkout screen needs to open. */
export type CheckoutSession = {
  /** The payment company's id for this attempt. */
  providerOrderId: string;
  /** The public key the checkout screen shows. */
  publishableKey: string;
};

/** The whole of what the rest of the project may do with payments. */
export type PaymentsService = {
  readonly ready: boolean;
  /** Which company is switched on, for the invoice footer and the logs. */
  readonly provider: string | null;
  createCheckout(request: CheckoutRequest): Promise<CheckoutSession>;
  /** True when this callback really came from the payment company. */
  verifyCallbackSignature(rawBody: string, signature: string | null): boolean;
};

/**
 * Checks the signature on a payment callback.
 *
 * The payment company signs the exact bytes it sent us. We sign the same bytes
 * with the shared secret and compare. Two details matter:
 *
 *  · the **raw** body is signed, not the parsed object — which is why the
 *    payment callback is one of the few things that is a route handler rather
 *    than a server function;
 *  · the comparison is done in constant time, so the answer cannot be guessed
 *    one character at a time by measuring how long it took.
 */
function verifySignature(rawBody: string, signature: string | null, secret: string): boolean {
  if (!signature) return false;

  const expected = createHmac("sha256", secret).update(rawBody, "utf8").digest();

  let given: Buffer;
  try {
    given = Buffer.from(signature.trim(), "hex");
  } catch {
    return false;
  }

  if (given.length !== expected.length) return false;
  return timingSafeEqual(given, expected);
}

/** The live one. */
function livePaymentsService(): PaymentsService {
  return {
    ready: true,
    provider: readSetting("PAYMENTS_PROVIDER") ?? null,

    async createCheckout() {
      // Stage S4 fills this in. Until then it refuses rather than pretending,
      // so nobody can build a paying screen on top of a placeholder.
      throw new Error(
        "Taking a payment is not built yet. It arrives with stage S4 (the business stage); the interface exists now so that no page calls the payment company directly in the meantime.",
      );
    },

    verifyCallbackSignature(rawBody, signature) {
      const settings = requireSettings("payments");
      return verifySignature(rawBody, signature, settings.PAYMENTS_WEBHOOK_SECRET!);
    },
  };
}

/** The stub. Refuses by name and says what to set. */
function stubPaymentsService(): PaymentsService {
  return {
    ready: false,
    provider: null,
    async createCheckout() {
      refuseUnconfigured("payments");
    },
    verifyCallbackSignature() {
      // Not a throw: an unsigned callback is a normal thing to refuse, and a
      // payment callback we cannot check is simply not trusted.
      return false;
    },
  };
}

/** Payments, live if they are set up and a loud stub if they are not. */
export function getPaymentsService(): PaymentsService {
  return isConfigured("payments") ? livePaymentsService() : stubPaymentsService();
}
