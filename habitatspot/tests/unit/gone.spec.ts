import { describe, expect, it } from "vitest";

import {
  GONE_ROBOTS,
  GONE_SCENE,
  GONE_STATUS,
  SIMILAR_COUNT,
  gone,
  goneHeaders,
  goneResponse,
  noSimilarLiveYet,
  type GoneRequest,
  type SimilarItem,
  type SimilarLiveLookup,
} from "@/lib/gone";

/**
 * "Gone for good".
 *
 * Plain English: an expired listing, a plot that sold and a job that was filled
 * all need the same answer — 410, which tells a search engine to drop the
 * address for good — and the same screen: Spot, one honest sentence, one useful
 * button, and three live things to look at instead. These tests hold that
 * promise in place, including the awkward part: what happens when looking up
 * those three live things is itself broken.
 */

const REQUEST: GoneRequest = {
  mode: "stay",
  kind: "listing",
  reason: "expired",
  itemNoun: "stay",
  where: "Kothrud, Pune",
};

/** A lookup that hands back more than we are allowed to show. */
const fiveLive: SimilarLiveLookup = async () =>
  Array.from({ length: 5 }, (_unused, i): SimilarItem => ({
    id: `id-${i}`,
    title: `A room in Kothrud ${i}`,
    to: `/stay/listing/a-room-${i}` as SimilarItem["to"],
    where: "Kothrud, Pune",
    price: "₹9,000 a month",
  }));

describe("gone()", () => {
  it("answers 410 and names the gone-for-good scene", async () => {
    const screen = await gone(REQUEST, fiveLive);
    expect(screen.status).toBe(GONE_STATUS);
    expect(screen.status).toBe(410);
    expect(screen.scene).toBe(GONE_SCENE);
    expect(screen.robots).toBe(GONE_ROBOTS);
  });

  it("offers exactly three live items, never the whole list", async () => {
    const screen = await gone(REQUEST, fiveLive);
    expect(screen.similar).toHaveLength(SIMILAR_COUNT);
    expect(screen.similar).toHaveLength(3);
  });

  it("gives one useful button, pointing at what is still live in that mode", async () => {
    const screen = await gone(REQUEST, fiveLive);
    expect(screen.action.to).toBe("/stay/search");
    expect(screen.action.label.length).toBeGreaterThan(0);
  });

  it("says what happened in the mode's own words", async () => {
    const screen = await gone(REQUEST, fiveLive);
    expect(screen.title).toBe("This one has expired");
    // the mode's noun and the real place, not "{noun}" and "{where}"
    expect(screen.body).toContain("stay");
    expect(screen.body).toContain("in Kothrud, Pune");
    expect(screen.body).not.toContain("{");
  });

  it("falls back to 'nearby' when it does not know where the item was", async () => {
    const screen = await gone({ ...REQUEST, where: undefined }, fiveLive);
    expect(screen.body).toContain("nearby");
    expect(screen.body).not.toContain("{");
  });

  it("has its own sentence for every reason a thing can be gone", async () => {
    const reasons = ["expired", "rented", "sold", "filled", "removed", "too-few"] as const;
    const titles = new Set<string>();
    for (const reason of reasons) {
      const screen = await gone({ ...REQUEST, reason });
      expect(screen.body).not.toContain("{");
      titles.add(screen.title);
    }
    expect(titles.size).toBe(reasons.length);
  });

  it("still returns the screen when the similar-items lookup breaks", async () => {
    const broken: SimilarLiveLookup = async () => {
      throw new Error("the database is having a moment");
    };
    const screen = await gone(REQUEST, broken);
    expect(screen.status).toBe(410);
    expect(screen.similar).toEqual([]);
  });

  it("shows nothing rather than inventing items before the listings tables exist", async () => {
    const screen = await gone(REQUEST, noSimilarLiveYet);
    expect(screen.similar).toEqual([]);
  });
});

describe("the answer on the wire", () => {
  it("is a real 410, told not to be indexed", async () => {
    const screen = await gone(REQUEST, fiveLive);
    const response = goneResponse(screen);
    expect(response.status).toBe(410);
    expect(response.headers.get("x-robots-tag")).toBe(GONE_ROBOTS);
  });

  it("carries a body when the caller has one to send", async () => {
    const screen = await gone(REQUEST, fiveLive);
    const response = goneResponse(screen, JSON.stringify({ gone: true }));
    expect(response.status).toBe(410);
    await expect(response.text()).resolves.toBe('{"gone":true}');
  });

  it("names the same headers wherever a 410 is sent from", () => {
    expect(goneHeaders()["x-robots-tag"]).toBe(GONE_ROBOTS);
  });
});
