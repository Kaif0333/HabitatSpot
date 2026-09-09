import { describe, expect, it, vi } from "vitest";

import { MODES, type Mode } from "@/lib/mode";
import { MODE_REGISTRY } from "@/features/mode-registry";
import { AREA_UNITS } from "@/lib/units";
import {
  buildSearchQuery,
  currencyMark,
  formatSearchAmount,
  isEmptySearch,
  POINT_KEYS,
  readSearchPoint,
  readSearchValues,
  searchSentence,
} from "@/components/forms/SearchBar/query";
import { SEARCH_SHAPES, searchKeys, searchShape } from "@/components/forms/SearchBar/shapes";

/**
 * The search bar's two halves that have no browser in them: the three shapes,
 * and the rules for reading a search out of a web address and writing one back
 * into it.
 *
 * Plain English: a search on HabitatSpot lives entirely in the address bar, so
 * a person can send one to somebody else. These tests are what keeps that
 * promise honest — that a shared address opens the same boxes, that a
 * hand-edited one cannot put an invented choice on the screen, and that the
 * three shapes still ask the questions the plan says each mode asks.
 */

const WORDING = { currency: "INR", locale: "en-IN" } as const;

/** A search somebody could really have made, one per mode. */
const FILLED: Readonly<Record<Mode, Record<string, string>>> = {
  stay: { where: "Kothrud, Pune", budget: "12000", basis: "daily", occupancy: "double" },
  buy: {
    where: "Shamirpet, Hyderabad",
    area: "2400",
    "area-unit": "sqft",
    price: "3500000",
    classification: "residential",
  },
  jobs: { role: "Delivery rider", where: "Hyderabad, India", type: "part-time" },
};

describe("the three shapes", () => {
  it("asks each mode's own opening question", () => {
    expect(SEARCH_SHAPES.stay.fields.map((field) => field.key)).toEqual([
      "where",
      "budget",
      "basis",
      "occupancy",
    ]);
    expect(SEARCH_SHAPES.buy.fields.map((field) => field.key)).toEqual([
      "where",
      "area",
      "price",
      "classification",
    ]);
    expect(SEARCH_SHAPES.jobs.fields.map((field) => field.key)).toEqual([
      "role",
      "where",
      "type",
    ]);
  });

  it("never grows into a wizard: four boxes at most, each one asked once", () => {
    for (const mode of MODES) {
      const shape = searchShape(mode);
      expect(shape.fields.length, `${mode} has too many boxes`).toBeLessThanOrEqual(4);
      const keys = shape.fields.map((field) => field.key);
      expect(new Set(keys).size, `${mode} asks the same thing twice`).toBe(keys.length);
    }
  });

  it("gives every box a label and every choice a word to read", () => {
    for (const mode of MODES) {
      for (const field of searchShape(mode).fields) {
        expect(field.label.length, `${mode}.${field.key} has no label`).toBeGreaterThan(0);
        expect(field.description.length, `${mode}.${field.key} has no help line`).toBeGreaterThan(0);
        if (field.kind === "choice" || field.kind === "toggle") {
          for (const option of field.options) {
            expect(option.label.length, `${mode}.${field.key} has a wordless choice`).toBeGreaterThan(0);
          }
        }
      }
    }
  });

  it("keeps a place box in every mode, because every search starts somewhere", () => {
    for (const mode of MODES) {
      const places = searchShape(mode).fields.filter((field) => field.kind === "place");
      expect(places, `${mode} has no place box`).toHaveLength(1);
    }
  });

  it("uses only names the results page already knows about", () => {
    // The filter list in the mode registry is what the results page reads. If
    // the two ever disagree, a search would arrive carrying a name nothing
    // looks at, which is a silently broken search.
    for (const mode of MODES) {
      const known = new Set(MODE_REGISTRY[mode].filters.map((filter) => filter.key));
      for (const field of searchShape(mode).fields) {
        expect(known.has(field.key), `${mode}: "${field.key}" is not in the mode registry`).toBe(true);
      }
    }
  });

  it("lists the unit beside the size it belongs to", () => {
    expect(searchKeys("buy")).toContain("area");
    expect(searchKeys("buy")).toContain("area-unit");
    expect(searchKeys("jobs")).toEqual(["role", "where", "type"]);
  });

  it("offers land in all four units the site measures in", () => {
    const area = SEARCH_SHAPES.buy.fields.find((field) => field.key === "area");
    expect(area?.kind).toBe("measure");
    if (area?.kind !== "measure") return;
    expect(area.units.map((unit) => unit.value)).toEqual([...AREA_UNITS]);
  });
});

describe("reading a search out of the address", () => {
  it("opens the boxes on what the address says", () => {
    const values = readSearchValues("stay", {
      where: "Kothrud, Pune",
      budget: "12000",
      basis: "daily",
      occupancy: "double",
    });
    expect(values).toEqual({
      where: "Kothrud, Pune",
      budget: "12000",
      basis: "daily",
      occupancy: "double",
    });
  });

  it("reads the browser's own address object as happily as a plain one", () => {
    const params = new URLSearchParams("role=Telecaller&where=Hyderabad&type=full-time");
    expect(readSearchValues("jobs", params)).toEqual({
      role: "Telecaller",
      where: "Hyderabad",
      type: "full-time",
    });
  });

  it("throws away a choice that does not exist", () => {
    // Someone editing the address by hand cannot make the bar show an option
    // the product does not have.
    expect(readSearchValues("buy", { classification: "moon" }).classification).toBe("");
    expect(readSearchValues("jobs", { type: "<script>" }).type).toBe("");
  });

  it("falls back to the everyday setting when a two-way switch is missing", () => {
    expect(readSearchValues("stay", {}).basis).toBe("monthly");
    expect(readSearchValues("stay", { basis: "weekly" }).basis).toBe("monthly");
    expect(readSearchValues("stay", { basis: "daily" }).basis).toBe("daily");
  });

  it("tidies a number somebody pasted in, and refuses one that is not a number", () => {
    expect(readSearchValues("stay", { budget: "12,000" }).budget).toBe("12000");
    expect(readSearchValues("stay", { budget: "₹ 12 000" }).budget).toBe("12000");
    expect(readSearchValues("stay", { budget: "-5" }).budget).toBe("5");
    expect(readSearchValues("stay", { budget: "0" }).budget).toBe("");
    expect(readSearchValues("stay", { budget: "many" }).budget).toBe("");
  });

  it("only believes a unit it can actually measure in", () => {
    expect(readSearchValues("buy", { area: "2400", "area-unit": "acre" })["area-unit"]).toBe("acre");
    expect(readSearchValues("buy", { area: "2400", "area-unit": "bigha" })["area-unit"]).toBe("");
  });

  it("squeezes typed words down to one line and a sensible length", () => {
    expect(readSearchValues("jobs", { role: "  delivery   rider \n" }).role).toBe("delivery rider");
    const long = "a".repeat(400);
    expect(readSearchValues("jobs", { role: long }).role).toHaveLength(120);
  });

  it("takes the first answer when a name appears twice", () => {
    const params = new URLSearchParams("where=Pune&where=Mumbai");
    expect(readSearchValues("stay", params).where).toBe("Pune");
    expect(readSearchValues("stay", { where: ["Pune", "Mumbai"] }).where).toBe("Pune");
  });
});

describe("the exact point beside the words", () => {
  it("keeps a pair of real coordinates", () => {
    expect(readSearchPoint({ lat: "17.385", lon: "78.4867" })).toEqual({
      lat: "17.385",
      lon: "78.4867",
    });
  });

  it("drops half a coordinate, and one that is not on the planet", () => {
    expect(readSearchPoint({ lat: "17.385" })).toEqual({});
    expect(readSearchPoint({ lat: "999", lon: "78.4867" })).toEqual({});
    expect(readSearchPoint({ lat: "here", lon: "there" })).toEqual({});
  });

  it("names the two it writes into the address", () => {
    expect(POINT_KEYS).toEqual({ latitude: "lat", longitude: "lon" });
  });
});

describe("writing a search back into the address", () => {
  it("leaves out every box nobody filled in", () => {
    expect(buildSearchQuery("stay", { where: "Kothrud", budget: "", occupancy: "" })).toEqual({
      where: "Kothrud",
    });
  });

  it("leaves out a switch that is still on its everyday setting", () => {
    expect(buildSearchQuery("stay", { where: "Kothrud", basis: "monthly" })).toEqual({
      where: "Kothrud",
    });
    expect(buildSearchQuery("stay", { where: "Kothrud", basis: "daily" })).toEqual({
      where: "Kothrud",
      basis: "daily",
    });
  });

  it("sends the unit with the size, and neither on its own", () => {
    expect(buildSearchQuery("buy", { area: "2400", "area-unit": "sqft" })).toEqual({
      area: "2400",
      "area-unit": "sqft",
    });
    expect(buildSearchQuery("buy", { "area-unit": "sqft" })).toEqual({});
  });

  it("carries the exact point only when a place was actually picked", () => {
    expect(
      buildSearchQuery("jobs", { where: "Hyderabad", lat: "17.385", lon: "78.4867" }),
    ).toEqual({ where: "Hyderabad", lat: "17.385", lon: "78.4867" });
    expect(buildSearchQuery("jobs", { where: "", lat: "17.385", lon: "78.4867" })).toEqual({});
  });

  it("survives a round trip, so a shared search opens as it was sent", () => {
    for (const mode of MODES) {
      const first = buildSearchQuery(mode, FILLED[mode]);
      const reopened = readSearchValues(mode, first);
      expect(buildSearchQuery(mode, reopened), `${mode} did not survive the round trip`).toEqual(
        first,
      );
    }
  });

  it("knows when nothing has been asked for at all", () => {
    expect(isEmptySearch("stay", {})).toBe(true);
    expect(isEmptySearch("stay", { basis: "monthly" })).toBe(true);
    expect(isEmptySearch("stay", { where: "Kothrud" })).toBe(false);
  });
});

describe("the words a screen reader hears", () => {
  it("says what the search is about to ask for", () => {
    const sentence = searchSentence("jobs", FILLED.jobs, WORDING);
    expect(sentence).toContain("Search jobs");
    expect(sentence).toContain("Delivery rider");
    expect(sentence).toContain("in Hyderabad, India");
    expect(sentence).toContain("part time");
  });

  it("says so plainly when nothing has been narrowed down", () => {
    expect(searchSentence("buy", {}, WORDING)).toContain("nothing narrowed down yet");
  });

  it("writes money the way the reader's own country writes it", () => {
    const rupees = formatSearchAmount("12000", WORDING);
    expect(rupees).toContain("12,000");
    expect(rupees).toContain("₹");
    expect(formatSearchAmount("0", WORDING)).toBe("");
    expect(formatSearchAmount("12000", { currency: "NOTACURRENCY" })).toBe("12000");
  });

  it("asks the browser for the currency mark rather than keeping a list of symbols", () => {
    expect(currencyMark("INR", "en-IN")).toBe("₹");
    expect(currencyMark("GBP", "en-GB")).toBe("£");
    expect(currencyMark("NOTACURRENCY")).toBe("");
  });
});

/* -------------------------------------------------------------------------
   The bar as the server sends it — that is, with no scripting at all
   ---------------------------------------------------------------------- */

/**
 * The search bar has to work before the page's own code arrives, and for
 * anyone who has scripting switched off. That is not a nicety: it is how the
 * site stays usable on a cheap phone on a bad connection, which is most of the
 * people this product is for.
 *
 * So these tests draw the bar exactly as the server sends it and check the
 * plain browser form is really there — an action, the ordinary "GET" method, a
 * real submit button, and a real control for every answer. The page's own code
 * is not running here, which is the whole point.
 *
 * The one thing standing in for the framework is the navigation helper, which
 * expects a page around it. Nothing else is faked.
 */
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: () => {} }) }));

/** The bar for one mode, as HTML, with no browser and no scripting. */
async function serverHtml(mode: Mode, values?: Record<string, string>): Promise<string> {
  const { renderToStaticMarkup } = await import("react-dom/server");
  const { createElement } = await import("react");
  const { SearchBar } = await import("@/components/forms/SearchBar/SearchBar");
  return renderToStaticMarkup(createElement(SearchBar, { mode, values }));
}

describe("with no scripting at all", () => {
  it("is a real form that submits to this mode's results page", async () => {
    for (const mode of MODES) {
      const html = await serverHtml(mode);
      expect(html, `${mode} has no form action`).toContain(`action="/${mode}/search"`);
      expect(html, `${mode} does not use the ordinary GET method`).toContain('method="get"');
      expect(html, `${mode} is not announced as a search`).toContain('role="search"');
      expect(html, `${mode} has no submit button`).toContain('type="submit"');
    }
  });

  it("draws a real control for every answer it asks for", async () => {
    const stay = await serverHtml("stay");
    expect(stay).toContain('name="where"');
    expect(stay).toContain('name="budget"');
    // The two-way switch is a pair of ordinary radio buttons, so it travels in
    // the address without a line of scripting.
    expect(stay).toContain('type="radio"');
    expect(stay).toContain('name="basis"');
    expect(stay).toContain('value="monthly"');
    // The list is the browser's own select until the page's code takes over.
    expect(stay).toContain('name="occupancy"');
    expect(stay).toContain("<select");
    expect(stay).toContain("Three sharing");

    const buy = await serverHtml("buy");
    expect(buy).toContain('name="area"');
    expect(buy).toContain('name="area-unit"');
    expect(buy).toContain('name="price"');
    expect(buy).toContain('name="classification"');
    expect(buy).toContain("Converted from agricultural");

    const jobs = await serverHtml("jobs");
    expect(jobs).toContain('name="role"');
    expect(jobs).toContain('name="where"');
    expect(jobs).toContain('name="type"');
    expect(jobs).toContain("Internship");
  });

  it("opens filled in when the address already carries a search", async () => {
    const html = await serverHtml("stay", FILLED.stay);
    expect(html).toContain('value="Kothrud, Pune"');
    expect(html).toContain('value="12000"');
  });

  it("shows the mode's promise line, and it is in the page the server sent", async () => {
    expect(await serverHtml("jobs")).toContain("Applying is free");
    expect(await serverHtml("stay")).toContain("all-in first month");
    expect(await serverHtml("buy")).toContain("indicative drawing, not a survey");
  });

  it("carries no point on the map until somebody picks a place from the list", async () => {
    // Those two hidden boxes are only drawn once the page's own code runs, so
    // a search made without scripting says nothing it cannot back up.
    const html = await serverHtml("stay");
    expect(html).not.toContain('name="lat"');
    expect(html).not.toContain('name="lon"');
  });
});

/**
 * The button at the end of the bar.
 *
 * Plain English: the shared button is built on a library part, and that part
 * writes `type="button"` on every button it draws. A button that says "button"
 * does nothing when it is pressed inside a form — so the search would only
 * work while the page's own code was running, and not before. These two tests
 * pin the rule down: what the caller asks for is what ends up on the page, and
 * a button nobody asked a question about is still the harmless kind.
 */
describe("the shared button and the type it carries", () => {
  /** One button, as HTML, with no browser. */
  async function buttonHtml(props: Record<string, unknown>): Promise<string> {
    const { renderToStaticMarkup } = await import("react-dom/server");
    const { createElement } = await import("react");
    const { Button } = await import("@/components/ui/button");
    return renderToStaticMarkup(createElement(Button, props, "Find a place"));
  }

  it("forwards the type it is given, so it can submit a form", async () => {
    expect(await buttonHtml({ type: "submit" })).toContain('type="submit"');
    expect(await buttonHtml({ type: "reset" })).toContain('type="reset"');
  });

  it("is still the harmless kind when nobody asks for a type", async () => {
    expect(await buttonHtml({})).toContain('type="button"');
  });

  it("is the button the search bar presses", async () => {
    for (const mode of MODES) {
      const html = await serverHtml(mode);
      // The shared button marks itself, so this fails the day the bar goes
      // back to a hand-rolled one — and the submit type is the whole point.
      expect(html, `${mode} does not use the shared button`).toContain('data-slot="button"');
      expect(html, `${mode} has no submit button`).toContain('type="submit"');
    }
  });
});
