import { z } from "zod";

import { getAddressLookupService } from "@/server/services/addressLookup";
import {
  cacheHeader,
  GEOCODE_BUDGET,
  proxyFailure,
  proxyRefusal,
  refuseIfOverLimit,
} from "@/server/services/proxyResponse";

/**
 * Address lookup, served from our own address.
 *
 * Plain English: what somebody types while looking for a home — a street, a
 * school, the area they are moving to — is a revealing thing to hand to a
 * stranger. So the "where" box does not ask the lookup company. It asks us, at
 * `/api/geocode?q=...`, and our server asks them. They see the words and one
 * server; they never see who typed them.
 *
 * Nothing about the person travels on: no account, no cookie, no network
 * address, and not the listing they were looking at when they typed it.
 *
 * Three things are refused before anything is passed on: too many requests from
 * one caller, a search too short to mean anything, and a search long enough to
 * be somebody testing what happens.
 */

const querySchema = z.object({
  q: z
    .string()
    .trim()
    .min(2, "Type at least two letters to search for a place.")
    .max(120, "That search is too long."),
  limit: z.coerce.number().int().min(1).max(8).optional(),
  lat: z.coerce.number().min(-90).max(90).optional(),
  lon: z.coerce.number().min(-180).max(180).optional(),
});

export async function GET(request: Request) {
  const tooBusy = await refuseIfOverLimit(request, GEOCODE_BUDGET);
  if (tooBusy) return tooBusy;

  const parameters = new URL(request.url).searchParams;
  const parsed = querySchema.safeParse({
    q: parameters.get("q") ?? "",
    limit: parameters.get("limit") ?? undefined,
    lat: parameters.get("lat") ?? undefined,
    lon: parameters.get("lon") ?? undefined,
  });

  if (!parsed.success) {
    // The visitor is shown the first problem in our own words. Nothing about
    // the shape of the request is described back to them.
    return proxyRefusal(
      "bad_request",
      parsed.error.issues[0]?.message ?? "That is not something we can look up.",
      { status: 400 },
    );
  }

  try {
    const places = await getAddressLookupService().search({
      text: parsed.data.q,
      limit: parsed.data.limit,
      near:
        parsed.data.lat !== undefined && parsed.data.lon !== undefined
          ? { latitude: parsed.data.lat, longitude: parsed.data.lon }
          : undefined,
    });

    return Response.json(
      { data: places },
      {
        headers: {
          // Kept briefly and only by shared caches, so retyping the same street
          // costs nothing while nobody's own browser holds on to their search.
          "cache-control": cacheHeader("search"),
          "x-content-type-options": "nosniff",
        },
      },
    );
  } catch (error) {
    return proxyFailure("api/geocode", error);
  }
}
