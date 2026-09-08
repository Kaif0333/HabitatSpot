import { isLiveSite, readSetting, refuseUnconfigured, settingOr } from "./config";
import { fetchUpstreamBytes, upstreamUrl, UpstreamError } from "./http";

/**
 * The satellite picture behind the outline-your-plot tool in Buy & Sell.
 *
 * Plain English: this is the one outside service in the whole build that
 * genuinely costs money per picture, and the one with a licence that can be
 * broken by accident. The decision of 5 September 2026 in `docs/decisions.md`
 * says it plainly: the keyless address we draw on the private review page is
 * fine for a review page and **not** fine for a public one, and a keyed
 * provider is a launch blocker.
 *
 * So this service is stricter than the others. On a laptop, with no key, it
 * works and says so. On the live site, with no key, it refuses — because a
 * quiet licence breach is worse than a missing picture.
 *
 * Like the street map, it is never called from a browser. The browser asks us
 * at `/api/tiles/satellite/...`, and we ask them.
 */

/** Where the satellite picture comes from when nothing else is set. */
const DEFAULT_UPSTREAM = "https://services.arcgisonline.com";

/** The tile address pattern at that service, when nothing else is set. */
const DEFAULT_PATH = "/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}";

/** What a satellite answer may be. Anything else is refused. */
const ALLOWED_CONTENT_TYPES = ["image/jpeg", "image/png", "image/webp"];

/** The furthest in anybody may zoom. Beyond this the pictures do not exist. */
const MAX_ZOOM = 21;

/** One tile of the map, identified the way every web map identifies one. */
export type TileCoordinates = {
  /** How far in. 0 is the whole world. */
  z: number;
  /** How far across. */
  x: number;
  /** How far down. */
  y: number;
};

/** One satellite picture, exactly as it came back. */
export type SatelliteTile = {
  bytes: ArrayBuffer;
  contentType: string;
};

/** The whole of what the rest of the project may do with satellite pictures. */
export type SatelliteTilesService = {
  readonly ready: boolean;
  fetchTile(tile: TileCoordinates): Promise<SatelliteTile>;
};

/** Checks a tile really names a square that can exist. */
function assertRealTile({ z, x, y }: TileCoordinates): TileCoordinates {
  const whole = [z, x, y].every((value) => Number.isInteger(value) && value >= 0);
  if (!whole || z > MAX_ZOOM) {
    throw new UpstreamError("satellite-tiles", "that is not a square on the map", {
      status: 400,
    });
  }

  // At zoom level z the world is a grid 2^z squares wide, so anything outside
  // that grid is a made-up address and never worth asking for.
  const gridWidth = 2 ** z;
  if (x >= gridWidth || y >= gridWidth) {
    throw new UpstreamError("satellite-tiles", "that square is off the edge of the world", {
      status: 400,
    });
  }

  return { z, x, y };
}

/** Puts the numbers into the address pattern. */
function fillPattern(pattern: string, tile: TileCoordinates): string {
  return pattern
    .replaceAll("{z}", String(tile.z))
    .replaceAll("{x}", String(tile.x))
    .replaceAll("{y}", String(tile.y));
}

/** The live one. */
function liveSatelliteService(): SatelliteTilesService {
  const upstream = settingOr("SATELLITE_TILES_UPSTREAM", DEFAULT_UPSTREAM);
  const pattern = settingOr("SATELLITE_TILES_PATH", DEFAULT_PATH);
  const key = readSetting("SATELLITE_TILES_API_KEY");

  return {
    ready: true,
    async fetchTile(tile) {
      const square = assertRealTile(tile);
      const { bytes, contentType } = await fetchUpstreamBytes({
        service: "satellite-tiles",
        url: upstreamUrl(
          "satellite-tiles",
          upstream,
          fillPattern(pattern, square),
          key ? { token: key } : {},
        ),
      });

      const type = (contentType ?? "").split(";")[0]!.trim();
      if (!ALLOWED_CONTENT_TYPES.includes(type)) {
        throw new UpstreamError(
          "satellite-tiles",
          `sent a kind of file we do not serve (${type || "unknown"})`,
        );
      }

      return { bytes, contentType: type };
    },
  };
}

/** The stub. Refuses by name and says what to set. */
function stubSatelliteService(): SatelliteTilesService {
  return {
    ready: false,
    async fetchTile() {
      refuseUnconfigured("satellite-tiles");
    },
  };
}

/**
 * The satellite service.
 *
 * Without a key it works while developing and refuses on the live site. With a
 * key it works everywhere. That one rule is the whole of the licence decision,
 * written where it cannot be forgotten.
 */
export function getSatelliteTilesService(): SatelliteTilesService {
  const hasKey = readSetting("SATELLITE_TILES_API_KEY") !== undefined;
  if (!hasKey && isLiveSite()) return stubSatelliteService();
  return liveSatelliteService();
}
