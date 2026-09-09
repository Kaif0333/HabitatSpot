import { connection } from "next/server";

/**
 * `/indexnow-key.txt` — the one file that proves a "we just published this" ping
 * really came from us.
 *
 * Plain English: Bing, Yandex and a few others accept a direct nudge the moment
 * a page appears, instead of waiting to be crawled. Anyone could send that nudge
 * about anybody's site, so the nudge carries a shared secret and the site has to
 * publish the same secret at an address on its own domain. They fetch it, the
 * two match, and the nudge is believed. (Google does not take part; Google reads
 * the sitemap. Nothing here affects Google either way.)
 *
 * The secret is not a secret in the usual sense — it is meant to be readable by
 * anybody. It is a **proof of control of the domain**, nothing more, which is
 * why `INDEXNOW_KEY` is deliberately not matched by the "no secrets in the
 * browser bundle" check in `scripts/gates.mjs`.
 *
 * ── Why the file has a fixed name instead of being named after the key ──────
 * The usual arrangement is to publish the key at `/<the key itself>.txt`, which
 * means the file's own address changes every time the key is rotated — and on
 * this site an address is a route, so rotating the key would mean a code change
 * and a deployment. The protocol allows the alternative we use: keep one fixed
 * address, and tell the service where to look by sending `keyLocation` with
 * every ping. Rotating the key is then one setting in the hosting dashboard.
 *
 * That only holds if the ping actually sends `keyLocation`. HS-052 owns the ping
 * helper; the exact line it must send is written into `docs/decisions.md` and
 * into the note on this route, so the two cannot drift apart:
 *
 *     keyLocation: `${SITE_URL}/indexnow-key.txt`
 *
 * ── Answering on any host ───────────────────────────────────────────────────
 * This is a route rather than a file sitting in `public/` for one reason: the
 * domain is not bought yet. A file in `public/` is copied into the build, so
 * the day the domain arrives the same bytes are served from both the hosting
 * address and the real domain — which is what we want — but the *key* would be
 * frozen into whichever build was last deployed. Reading it at request time
 * means the founder can set or rotate the key in the hosting dashboard and the
 * next request answers with the new one, on every host the site answers on.
 */

/**
 * What a usable key looks like: 8 to 128 characters, letters, digits and
 * dashes. That is the protocol's own rule, and checking it here turns a
 * mistyped setting into a plain "not found" rather than a service quietly
 * refusing every ping we send for a week.
 */
const KEY_SHAPE = /^[A-Za-z0-9-]{8,128}$/;

export async function GET(): Promise<Response> {
  // Wait for a real request rather than being answered once at build time, so
  // rotating the key is a setting change and not a deployment.
  await connection();

  const key = (process.env.INDEXNOW_KEY ?? "").trim();

  if (!KEY_SHAPE.test(key)) {
    // No key set, or a mistyped one. Say "there is nothing here" plainly: a
    // blank file that answers with 200 would tell the service our proof is an
    // empty string, and every ping would be refused with no clue why.
    return new Response("Not found\n", {
      status: 404,
      headers: {
        "content-type": "text/plain; charset=utf-8",
        "cache-control": "no-store",
      },
    });
  }

  // The key alone, with nothing around it — not even a line ending. The
  // service compares the whole body against the key it was sent.
  return new Response(key, {
    headers: {
      "content-type": "text/plain; charset=utf-8",
      // Short-lived on purpose: a rotated key must take effect within minutes,
      // and this file is fetched a handful of times a day at most.
      "cache-control": "public, max-age=300, must-revalidate",
    },
  });
}
