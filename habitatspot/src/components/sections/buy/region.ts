import { cookies, headers } from "next/headers";

import { localeFor } from "@/lib/locale";
import { REGION_HEADERS, regionFromCookies, resolveRegion, type Region } from "@/lib/region";

/**
 * Which country, currency and units this visitor is being shown.
 *
 * Plain English: the Buy search box has to say "₹" or "£", and has to offer
 * acres or hectares, before the visitor has told us anything. The proxy
 * (`src/proxy.ts`) has already worked that out on every request — it puts the
 * answer in a cookie for next time and in a header for this time — so all this
 * does is read what is already there, in the order the proxy decided:
 *
 *   1. anything the visitor chose by hand (the cookie) always wins;
 *   2. otherwise the country the hosting platform detected (the header);
 *   3. otherwise India, the pilot country.
 *
 * Reading a cookie is a "who is this, right now?" question, so anything that
 * calls this has to sit inside its own boundary on a page that is otherwise
 * built ahead of time. On this page that boundary is the search panel, and it
 * has a placeholder of exactly its own height so nothing on the page jumps.
 *
 * This is written out here rather than borrowed from the Stay folder on
 * purpose: the three modes share the shell and the design system and nothing
 * else, so one mode never reaches into another mode's code. Anything genuinely
 * shared lives in `src/lib` or `src/features/mode-registry.ts`, which is where
 * both of these two lines come from.
 */
export async function readRegion(): Promise<Region> {
  const [cookieStore, headerList] = await Promise.all([cookies(), headers()]);
  const chosen = regionFromCookies((name) => cookieStore.get(name)?.value);
  return resolveRegion(headerList.get(REGION_HEADERS.country), chosen);
}

/**
 * The formatting tag for this visitor, e.g. `en-IN`.
 *
 * English is the only language at launch, so the tag is the language plus the
 * country. It decides how a number is grouped and which currency symbol the
 * browser writes — which is why money is formatted on the server and not in the
 * browser, where a cached page would flash the wrong one.
 */
export function readLocale(region: Region): string {
  return localeFor(region.country);
}
