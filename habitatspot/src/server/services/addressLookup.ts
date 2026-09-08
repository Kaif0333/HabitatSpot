import { z } from "zod";

import { settingOr } from "./config";
import { fetchUpstreamJson, upstreamUrl } from "./http";

/**
 * Address lookup: turning what somebody types into a real place.
 *
 * Plain English: what a person types while looking for a home — a street, a
 * school, the name of the area they are moving to — is a revealing thing to
 * hand to a stranger. So, exactly like the map, no browser ever asks the
 * lookup company directly. The browser asks us at `/api/geocode`, and this
 * file asks them.
 *
 * The service is Photon, run by Komoot in Germany, on OpenStreetMap data. It
 * needs no key, so there is no stub half here — only the doorway, so that no
 * page can start calling the company itself.
 *
 * What we send on is the search words and nothing else: no account, no cookie,
 * no network address, and no listing the person was looking at.
 */

/** Where address lookup happens when nothing else is set. */
const DEFAULT_UPSTREAM = "https://photon.komoot.io";

/** How many answers we ever ask for. Enough for a dropdown, and no more. */
const MAX_RESULTS = 8;

/** One place somebody could have meant. */
export type Place = {
  /** What to show in the list, e.g. "Indiranagar, Bengaluru, India". */
  label: string;
  /** North-south, in degrees. */
  latitude: number;
  /** East-west, in degrees. */
  longitude: number;
  /** The country, when the answer named one. */
  country: string | null;
  /** The town or city, when the answer named one. */
  city: string | null;
};

/** What the rest of the project may ask for. */
export type AddressLookupQuery = {
  /** What the person typed. */
  text: string;
  /** How many answers to return, at most `MAX_RESULTS`. */
  limit?: number;
  /** Where the person already is, so nearby places come first. Optional. */
  near?: { latitude: number; longitude: number };
};

/** The whole of what the rest of the project may do with address lookup. */
export type AddressLookupService = {
  readonly ready: boolean;
  search(query: AddressLookupQuery): Promise<Place[]>;
};

export const addressLookupQuerySchema = z.object({
  text: z
    .string()
    .trim()
    .min(2, "Type at least two letters to search for a place.")
    .max(120, "That search is too long."),
  limit: z.coerce.number().int().min(1).max(MAX_RESULTS).default(MAX_RESULTS),
  near: z
    .object({
      latitude: z.coerce.number().min(-90).max(90),
      longitude: z.coerce.number().min(-180).max(180),
    })
    .optional(),
});

/**
 * The shape we accept back.
 *
 * Written loosely on purpose: an answer with a field missing is a place we can
 * still show, and a strict shape would throw away a perfectly good result
 * because one line of an address was absent.
 */
const answerSchema = z.object({
  features: z
    .array(
      z.object({
        geometry: z.object({ coordinates: z.array(z.number()).min(2) }).optional(),
        properties: z
          .object({
            name: z.string().optional(),
            street: z.string().optional(),
            district: z.string().optional(),
            city: z.string().optional(),
            state: z.string().optional(),
            country: z.string().optional(),
          })
          .optional(),
      }),
    )
    .default([]),
});

/** Builds the one line a person reads, skipping anything that was not given. */
function labelFor(properties: Record<string, string | undefined>): string {
  return [
    properties.name,
    properties.street,
    properties.district,
    properties.city,
    properties.state,
    properties.country,
  ]
    .filter((part): part is string => typeof part === "string" && part.trim() !== "")
    // The same word twice in one line reads badly: "Bengaluru, Bengaluru".
    .filter((part, index, parts) => parts.indexOf(part) === index)
    .join(", ");
}

/** The address-lookup service. */
export function getAddressLookupService(): AddressLookupService {
  const upstream = settingOr("ADDRESS_LOOKUP_UPSTREAM", DEFAULT_UPSTREAM);

  return {
    ready: true,
    async search(query) {
      const clean = addressLookupQuerySchema.parse(query);

      const search: Record<string, string> = {
        q: clean.text,
        limit: String(clean.limit),
      };
      if (clean.near) {
        search.lat = String(clean.near.latitude);
        search.lon = String(clean.near.longitude);
      }

      const answer = answerSchema.parse(
        await fetchUpstreamJson<unknown>({
          service: "address-lookup",
          url: upstreamUrl("address-lookup", upstream, "api", search),
        }),
      );

      return answer.features.flatMap((feature) => {
        const coordinates = feature.geometry?.coordinates;
        if (!coordinates) return [];
        // The answer gives east-west first, then north-south. Everything else
        // in this project says north-south first, so it is swapped once, here.
        const [longitude, latitude] = coordinates;
        if (longitude === undefined || latitude === undefined) return [];

        const properties = feature.properties ?? {};
        const label = labelFor(properties);
        if (label === "") return [];

        return [
          {
            label,
            latitude,
            longitude,
            country: properties.country ?? null,
            city: properties.city ?? null,
          },
        ];
      });
    },
  };
}
