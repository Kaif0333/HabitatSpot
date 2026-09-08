import { ConsentBarClient } from "./ConsentBarClient";
import { readConsentState } from "./server";

/**
 * The consent bar, decided on the server.
 *
 * Plain English: the rules run here, where the region, the sign-in state and
 * the browser's privacy signal actually are. If there is nothing to ask, this
 * returns nothing at all and not one line of the bar's code is sent to the
 * browser — which is what "an anonymous visitor sees no banner" means in
 * practice, rather than a hidden bar waiting in the page.
 *
 * It reads cookies and headers, so whatever mounts it must wrap it in a
 * `<Suspense>` boundary; with the newer caching model on, reading request data
 * outside one is a build error. In the root layout it is mounted with a `null`
 * fallback, so the page never waits for it and nothing jumps when it arrives.
 */
export async function ConsentBar() {
  const decision = await readConsentState();

  if (decision.surface === "none") return null;

  return <ConsentBarClient decision={decision} />;
}
