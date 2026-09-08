import type { ServiceId } from "./registry";

/**
 * The one way our server talks to somebody else's server.
 *
 * Plain English: every outside call in the project goes through this function,
 * and it is deliberately boring. It always does the same four things:
 *
 *  1. **Sends nothing about the visitor.** No cookies, no browser details, no
 *     referring page — only the address we are asking for. That is what lets
 *     the privacy page say that the map company never learns who is reading.
 *  2. **Gives up.** A service that stops answering must not hold a page open
 *     for ever, so every call has a time limit.
 *  3. **Says who we are**, in one honest line, so a free service can reach us
 *     if we are ever asking too often.
 *  4. **Keeps their error to itself.** A failure comes back as our own typed
 *     error with the status number. Whatever they wrote in the body is never
 *     passed on to a visitor, because it is not ours to show and may contain
 *     the request we sent.
 */

/** How long we wait for an outside service before giving up. */
const DEFAULT_TIMEOUT_SECONDS = 8;

/** The most we will read from an outside service in one answer. */
const DEFAULT_MAX_BYTES = 4 * 1024 * 1024;

/** One second, in the milliseconds the timer wants. Written once, here. */
const MILLISECONDS_PER_SECOND = 1000;

/** How we introduce ourselves to a free service that may want to reach us. */
const USER_AGENT = "HabitatSpot/1.0 (+https://habitatspot.com)";

/** An outside service refused, broke, or took too long. */
export class UpstreamError extends Error {
  readonly kind = "upstream" as const;
  readonly service: ServiceId;
  /** The status they gave, or `null` when we never got that far. */
  readonly status: number | null;
  /** True when we gave up waiting rather than being refused. */
  readonly timedOut: boolean;

  constructor(
    service: ServiceId,
    message: string,
    options: { status?: number | null; timedOut?: boolean } = {},
  ) {
    super(`${service}: ${message}`);
    this.name = "UpstreamError";
    this.service = service;
    this.status = options.status ?? null;
    this.timedOut = options.timedOut ?? false;
  }
}

/** True when the failure was an outside service rather than us. */
export function isUpstreamError(error: unknown): error is UpstreamError {
  return error instanceof UpstreamError;
}

/** What one outside call needs to know. */
export type UpstreamRequest = {
  /** Which register entry this call belongs to. Used in every error message. */
  service: ServiceId;
  /** The full address. Built by `upstreamUrl()` so it cannot wander off-host. */
  url: URL;
  /** Anything the service needs, such as a key. Never a visitor's own headers. */
  headers?: Record<string, string>;
  method?: "GET" | "POST";
  /** A JSON body, for the two services we send one to. */
  json?: unknown;
  timeoutSeconds?: number;
};

/**
 * Builds the address of an outside call, and refuses to build a bad one.
 *
 * The base always comes from a setting we control, never from anything a
 * visitor sent. The path is checked segment by segment, so a request cannot
 * climb out of the folder we meant it to stay in, and the scheme must be
 * `https:` — a plain `http:` base would send the request in the clear.
 */
export function upstreamUrl(
  service: ServiceId,
  base: string,
  path: string,
  query: Record<string, string> = {},
): URL {
  let baseUrl: URL;
  try {
    baseUrl = new URL(base);
  } catch {
    throw new UpstreamError(service, `the configured address "${base}" is not a web address`);
  }

  if (baseUrl.protocol !== "https:" && baseUrl.hostname !== "localhost") {
    throw new UpstreamError(
      service,
      `the configured address "${base}" is not https, so the request would travel in the open`,
    );
  }

  const segments = path.split("/").filter((segment) => segment.length > 0);
  for (const segment of segments) {
    if (segment === "." || segment === "..") {
      throw new UpstreamError(service, "a path may not step up out of its own folder");
    }
  }

  const url = new URL(
    `${baseUrl.pathname.replace(/\/+$/, "")}/${segments.join("/")}`,
    baseUrl.origin,
  );
  for (const [name, value] of Object.entries(query)) url.searchParams.set(name, value);
  return url;
}

/**
 * Makes the call.
 *
 * Returns the raw answer, so the caller decides whether it is a picture, a map
 * tile or a piece of JSON. A non-2xx answer throws instead of coming back.
 */
export async function fetchUpstream(request: UpstreamRequest): Promise<Response> {
  const seconds = request.timeoutSeconds ?? DEFAULT_TIMEOUT_SECONDS;

  const headers: Record<string, string> = {
    "user-agent": USER_AGENT,
    accept: "*/*",
    ...request.headers,
  };
  if (request.json !== undefined) headers["content-type"] = "application/json";

  let response: Response;
  try {
    response = await fetch(request.url, {
      method: request.method ?? "GET",
      headers,
      body: request.json === undefined ? undefined : JSON.stringify(request.json),
      // Nothing about the visitor travels with this call, and nothing comes
      // back into our own cache: a tile or a search answer is cached by the
      // headers we put on our own response instead.
      credentials: "omit",
      redirect: "follow",
      referrerPolicy: "no-referrer",
      cache: "no-store",
      signal: AbortSignal.timeout(seconds * MILLISECONDS_PER_SECOND),
    });
  } catch (error) {
    const timedOut = error instanceof DOMException && error.name === "TimeoutError";
    throw new UpstreamError(
      request.service,
      timedOut ? `did not answer within ${seconds} seconds` : "could not be reached",
      { timedOut },
    );
  }

  if (!response.ok) {
    throw new UpstreamError(request.service, `answered with status ${response.status}`, {
      status: response.status,
    });
  }

  return response;
}

/** The answer as JSON, or a typed error. The body is never quoted back. */
export async function fetchUpstreamJson<T>(request: UpstreamRequest): Promise<T> {
  const response = await fetchUpstream({ ...request, headers: { accept: "application/json", ...request.headers } });
  try {
    return (await response.json()) as T;
  } catch {
    throw new UpstreamError(request.service, "sent something that is not readable as JSON");
  }
}

/**
 * The answer as raw bytes, with a size cap.
 *
 * The cap matters: without it, one confused upstream answer could fill our
 * server's memory. A tile is a few dozen kilobytes, so four megabytes is a
 * generous ceiling that a real answer never reaches.
 */
export async function fetchUpstreamBytes(
  request: UpstreamRequest,
  maxBytes: number = DEFAULT_MAX_BYTES,
): Promise<{ bytes: ArrayBuffer; contentType: string | null }> {
  const response = await fetchUpstream(request);

  const declared = Number(response.headers.get("content-length") ?? Number.NaN);
  if (Number.isFinite(declared) && declared > maxBytes) {
    throw new UpstreamError(request.service, "sent an answer larger than we are willing to read");
  }

  const bytes = await response.arrayBuffer();
  if (bytes.byteLength > maxBytes) {
    throw new UpstreamError(request.service, "sent an answer larger than we are willing to read");
  }

  return { bytes, contentType: response.headers.get("content-type") };
}
