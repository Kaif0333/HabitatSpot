import { getMapTilesService, rewriteStyleDocument } from "@/server/services/mapTiles";
import {
  cacheHeader,
  proxyFailure,
  proxyRefusal,
  refuseIfOverLimit,
  TILE_BUDGET,
} from "@/server/services/proxyResponse";

/**
 * The street map, served from our own address.
 *
 * Plain English: a map tile request tells whoever answers it exactly which
 * street somebody is looking at. If the browser fetched the map itself, the map
 * company would quietly learn what every reader of HabitatSpot is looking for.
 * So the browser asks us instead, and we ask them. They see one server — ours.
 *
 * That is the promise on the privacy page (product specification §4.5), and it
 * is why this file exists at all.
 *
 * Everything the map needs comes through here: the style document that says how
 * the map should look, the squares of the map itself, the typefaces used for
 * street labels, and the small pictures used for symbols. Before the style
 * document is handed on, every address inside it is rewritten to point back at
 * this same route — otherwise the browser would read the instructions and go
 * straight to the map company after all.
 *
 * Caching and rate limiting are both here rather than left for later: without
 * caching we would fetch the same square hundreds of times a day, and without a
 * limit one script could get us blocked by a free service every visitor relies
 * on.
 */

/** Where this route lives, so the rewritten style document can point back. */
const OUR_TILES_PATH = "/api/tiles/map";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ path: string[] }> },
) {
  const tooBusy = await refuseIfOverLimit(request, TILE_BUDGET);
  if (tooBusy) return tooBusy;

  const { path } = await params;
  if (!Array.isArray(path) || path.length === 0) {
    return proxyRefusal("bad_request", "That is not part of the map.", { status: 400 });
  }

  try {
    const map = getMapTilesService();
    const asset = await map.fetchAsset(path.join("/"));

    // Everything except the style document is passed on exactly as it came.
    if (asset.contentType !== "application/json") {
      return new Response(asset.bytes, {
        headers: {
          "content-type": asset.contentType,
          "cache-control": cacheHeader("tile"),
          // The map company's name is nobody's business but ours; the credit
          // the map licence requires is drawn on the map itself.
          "x-content-type-options": "nosniff",
        },
      });
    }

    // The style document is the one thing that must be changed on the way
    // through: it lists the addresses the browser will go to next.
    const styleJson = new TextDecoder().decode(asset.bytes);
    const rewritten = rewriteStyleDocument(
      styleJson,
      map.upstreamOrigin,
      `${ourOrigin(request)}${OUR_TILES_PATH}`,
    );

    return new Response(rewritten, {
      headers: {
        "content-type": "application/json; charset=utf-8",
        "cache-control": cacheHeader("style"),
        "x-content-type-options": "nosniff",
      },
    });
  } catch (error) {
    return proxyFailure("api/tiles/map", error);
  }
}

/**
 * Our own address, for the rewritten style document.
 *
 * Taken from the request itself rather than from a setting on purpose: a
 * preview deployment must point its map at its own proxy, not at the live
 * site's, and the request is the only thing that knows which one this is.
 */
function ourOrigin(request: Request): string {
  return new URL(request.url).origin;
}
