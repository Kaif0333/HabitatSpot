import { getSatelliteTilesService } from "@/server/services/satelliteTiles";
import {
  cacheHeader,
  proxyFailure,
  proxyRefusal,
  refuseIfOverLimit,
  TILE_BUDGET,
} from "@/server/services/proxyResponse";

/**
 * The satellite picture, served from our own address.
 *
 * Plain English: same reasoning as the street map next door — a picture request
 * says which patch of ground somebody is looking at, so the browser asks us and
 * we ask the satellite company. They see our server and never a visitor.
 *
 * One extra rule lives behind this route, in the service itself: without a key,
 * the satellite picture works while somebody is building on their own machine
 * and is refused on the live site. That is the licence decision of
 * 5 September 2026 in `docs/decisions.md`, and refusing is the point — a
 * missing picture is a bug somebody fixes, a quiet licence breach is not.
 *
 * The address is `/api/tiles/satellite/{z}/{x}/{y}` — how far in, how far
 * across, how far down — which is how every web map on earth names a square.
 */

export async function GET(
  request: Request,
  { params }: { params: Promise<{ z: string; x: string; y: string }> },
) {
  const tooBusy = await refuseIfOverLimit(request, TILE_BUDGET);
  if (tooBusy) return tooBusy;

  const { z, x, y } = await params;

  // The last part of the address may carry a file ending, e.g. "4321.jpg".
  const numbers = [z, x, y].map((part) => Number(part.replace(/\.[a-z0-9]+$/i, "")));
  if (numbers.some((value) => !Number.isInteger(value) || value < 0)) {
    return proxyRefusal("bad_request", "That is not a square on the map.", { status: 400 });
  }

  try {
    const [zoom, across, down] = numbers as [number, number, number];
    const tile = await getSatelliteTilesService().fetchTile({ z: zoom, x: across, y: down });

    return new Response(tile.bytes, {
      headers: {
        "content-type": tile.contentType,
        "cache-control": cacheHeader("tile"),
        "x-content-type-options": "nosniff",
      },
    });
  } catch (error) {
    return proxyFailure("api/tiles/satellite", error);
  }
}
