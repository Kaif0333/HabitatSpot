import { settingOr } from "./config";
import { fetchUpstreamBytes, upstreamUrl, UpstreamError } from "./http";

/**
 * The street map behind every listing and area page.
 *
 * Plain English: a map tile request tells whoever answers it exactly which
 * street somebody is looking at. So no browser ever asks the map company
 * directly. The browser asks us, at `/api/tiles/map/...`, and this file asks
 * them. The map company sees one server — ours — and never a visitor.
 *
 * That is not a nicety. It is the promise the privacy page makes, in the
 * product specification §4.5: fonts and map tiles are served from our own
 * domain so that no third party learns who is reading.
 *
 * What comes back is a mixture: the style document that describes how the map
 * should look, the tiles themselves, the label typefaces, and the little
 * pictures used for map symbols. All of them live under one address, so one
 * doorway covers the lot.
 */

/** Where the map comes from when nothing else is set. */
const DEFAULT_UPSTREAM = "https://tiles.openfreemap.org";

/**
 * What the answer may be.
 *
 * An allow-list rather than "whatever they sent", so a confused upstream answer
 * cannot turn our own address into a way of serving arbitrary files. Anything
 * not on this list is refused.
 */
const ALLOWED_CONTENT_TYPES = [
  "application/json",
  "application/x-protobuf",
  "application/vnd.mapbox-vector-tile",
  "application/octet-stream",
  "image/png",
  "image/webp",
  "image/jpeg",
  "text/plain",
];

/**
 * A path we are prepared to pass on: letters, digits, the usual punctuation and
 * a plain space.
 *
 * The space matters. Street labels are drawn with typefaces the map asks for by
 * their real names — "fonts/Noto Sans Regular/0-255.pbf" — and the framework
 * hands this route the decoded name, spaces and all. Without the space here
 * every one of those refusals was a 400 and the map drew with no street names
 * on it at all. Stepping up out of the folder is refused separately, below and
 * again in `upstreamUrl`, so allowing a space opens nothing.
 */
const SAFE_PATH = /^[A-Za-z0-9._~/@ -]{1,300}$/;

/** One piece of the map, exactly as it came back. */
export type MapAsset = {
  bytes: ArrayBuffer;
  contentType: string;
};

/** The whole of what the rest of the project may do with the map. */
export type MapTilesService = {
  readonly ready: boolean;
  /** Where the map comes from. Shown on the map as the required credit. */
  readonly upstreamOrigin: string;
  /** Fetch one piece of the map by its path, e.g. `styles/liberty`. */
  fetchAsset(path: string): Promise<MapAsset>;
};

/** True when this path is one we are willing to ask for. */
function assertSafePath(path: string): string {
  const trimmed = path.replace(/^\/+/, "");
  if (!SAFE_PATH.test(trimmed) || trimmed.includes("..")) {
    throw new UpstreamError("map-tiles", "that is not a map address we will pass on", {
      status: 400,
    });
  }
  return trimmed;
}

/**
 * The map service.
 *
 * There is no stub half here, and that is deliberate: the map has no key to
 * forget. It has a sensible address built in, so it works out of the box and
 * the setting only exists so the address can be changed without a deployment.
 */
export function getMapTilesService(): MapTilesService {
  const upstream = settingOr("MAP_TILES_UPSTREAM", DEFAULT_UPSTREAM);

  return {
    ready: true,
    upstreamOrigin: new URL(upstream).origin,

    async fetchAsset(path) {
      const safe = assertSafePath(path);
      const { bytes, contentType } = await fetchUpstreamBytes({
        service: "map-tiles",
        url: upstreamUrl("map-tiles", upstream, safe),
      });

      const type = (contentType ?? "application/octet-stream").split(";")[0]!.trim();
      if (!ALLOWED_CONTENT_TYPES.includes(type)) {
        throw new UpstreamError("map-tiles", `sent a kind of file we do not serve (${type})`);
      }

      return { bytes, contentType: type };
    },
  };
}

/**
 * Rewrites a map style document so every address inside it points back at us.
 *
 * A style document is the map's instructions: where the tiles are, where the
 * label typefaces are, where the symbol pictures are. Left alone, it would send
 * the browser straight to the map company and undo the whole point of the
 * proxy. So before we hand it on we replace every mention of their address with
 * our own.
 *
 * The replacement is done on the text of the document rather than by walking
 * its structure, because the addresses appear in several differently-shaped
 * places and a missed one is a leak. Working on the text catches all of them.
 */
export function rewriteStyleDocument(
  styleJson: string,
  upstreamOrigin: string,
  ourTilesPath: string,
): string {
  const rewritten = styleJson.split(`${upstreamOrigin}/`).join(`${ourTilesPath}/`);

  if (rewritten.includes(upstreamOrigin)) {
    // Belt and braces: if anything still points at them, we would rather serve
    // no map than quietly send every reader's street to somebody else.
    throw new UpstreamError(
      "map-tiles",
      "sent a style document we could not fully redirect through our own domain",
    );
  }

  return rewritten;
}
