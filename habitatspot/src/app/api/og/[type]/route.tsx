import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { z } from "zod";

import { MODES } from "@/lib/mode";
import {
  OG_GEOMETRY,
  OG_HEADLINES,
  ogTemplate,
  type OgFormat,
  type OgVariant,
} from "@/components/brand/ogTemplate";
import { SITE_URL } from "@/server/seo/site";
import { proxyFailure, proxyRefusal, refuseIfOverLimit } from "@/server/services/proxyResponse";
import type { RateBudget } from "@/server/services/rateLimit";

/**
 * `/api/og/{type}` — a share picture, composed on request.
 *
 * Plain English: when somebody pastes a link to HabitatSpot into a chat app, a
 * message board or a social network, that service fetches one picture to show
 * underneath it. For the front door and the three mode homes that picture is
 * already a file on disk (`public/og`), written once by the export script and
 * served straight from the edge — no code runs at all.
 *
 * This address is for everything that cannot be a file: one listing, one job.
 * It draws the same card with that item's own title on it. It exists now, with
 * the site-wide variants working end to end, so that the ticket which adds
 * listings has a finished, tested picture route to call rather than a new
 * problem to solve on the day.
 *
 * Three things it will not do:
 *  · it never runs the real share-image component. That component animates and
 *    draws the mascot on a live canvas, and this renderer has neither. It draws
 *    the flat twin, `src/components/brand/ogTemplate.tsx`, from the same numbers;
 *  · it never takes a picture from somewhere that is not ours;
 *  · it never puts anything on the card that a person typed, without first
 *    checking its length and cutting it. A share card is a picture of our brand
 *    and somebody else's words, and the words go second.
 */

/** The four site-wide cards, plus the two per-item ones. */
const TYPES = ["root", "stay", "buy", "jobs", "listing", "job"] as const;

/** How often one caller may ask for a picture. The plan's figure for any of our own addresses. */
const OG_BUDGET: RateBudget = {
  bucket: "og-image",
  allowance: 60,
  windowSeconds: 60,
};

/** The longest a title may be before it is cut. Two lines at the card's size. */
const MAX_HEADLINE = 90;
const MAX_SUBLINE = 70;

const requestSchema = z.object({
  type: z.enum(TYPES),
  /** The item's own title. Only read for `listing` and `job`. */
  title: z.string().trim().min(1).max(MAX_HEADLINE).optional(),
  /** The quiet second line: the area and price, or the employer and pay. */
  subline: z.string().trim().min(1).max(MAX_SUBLINE).optional(),
  /** Which mode's colours to draw in. Needed for the two per-item types. */
  mode: z.enum(MODES).optional(),
  /** The social card, or the email header band. */
  format: z.enum(["og", "email"]).default("og"),
});

/** Which colours a card is drawn in. */
function variantFor(parsed: z.infer<typeof requestSchema>): OgVariant {
  if (parsed.type === "listing" || parsed.type === "job") return parsed.mode ?? "stay";
  return parsed.type;
}

/**
 * The mascot sprite.
 *
 * Read from the folder the site serves, and if that is not readable where this
 * code happens to be running, asked for over the site's own address. If neither
 * works the card is drawn without him rather than not drawn at all — a share
 * picture that fails is a link with no picture, which is worse than a plain one.
 */
let spotSprite: string | null | undefined;
async function loadSpot(): Promise<string | undefined> {
  if (spotSprite !== undefined) return spotSprite ?? undefined;

  const asData = (bytes: Uint8Array) =>
    `data:image/png;base64,${Buffer.from(bytes).toString("base64")}`;

  try {
    const bytes = await readFile(join(process.cwd(), "public", "spot", "spot-happy-1024.png"));
    spotSprite = asData(bytes);
    return spotSprite;
  } catch {
    // Not on disk where this is running — ask the site for it instead.
  }

  try {
    const response = await fetch(`${SITE_URL}/spot/spot-happy-1024.png`, {
      signal: AbortSignal.timeout(2_000),
    });
    if (!response.ok) throw new Error(`spot sprite answered ${response.status}`);
    spotSprite = asData(new Uint8Array(await response.arrayBuffer()));
    return spotSprite;
  } catch {
    spotSprite = null;
    return undefined;
  }
}

export async function GET(request: Request, context: { params: Promise<{ type: string }> }) {
  const tooBusy = await refuseIfOverLimit(request, OG_BUDGET);
  if (tooBusy) return tooBusy;

  const { type } = await context.params;
  const search = new URL(request.url).searchParams;

  const parsed = requestSchema.safeParse({
    type,
    title: search.get("title") ?? undefined,
    subline: search.get("subline") ?? undefined,
    mode: search.get("mode") ?? undefined,
    format: search.get("format") ?? undefined,
  });

  if (!parsed.success) {
    return proxyRefusal("bad_request", "That is not a share picture we draw.", { status: 404 });
  }

  const variant = variantFor(parsed.data);
  const format: OgFormat = parsed.data.format;
  const size = format === "email" ? OG_GEOMETRY.email : OG_GEOMETRY.og;

  try {
    const image = new ImageResponse(
      ogTemplate({
        variant,
        format,
        headline: parsed.data.title ?? OG_HEADLINES[variant],
        subline: parsed.data.subline,
        spot: await loadSpot(),
      }),
      { width: size.w, height: size.h },
    );

    // The picture for one address never changes, so it may be kept for a long
    // time. A listing that is edited gets a new fingerprint in its address.
    const headers = new Headers(image.headers);
    headers.set("cache-control", "public, max-age=3600, s-maxage=604800, stale-while-revalidate=604800");
    return new Response(image.body, { status: image.status, headers });
  } catch (error) {
    return proxyFailure("og-image", error);
  }
}
