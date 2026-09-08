/**
 * Areas and distances — stored one way, shown four ways.
 *
 * Plain English: a plot is a plot. How big it *reads* depends on who is
 * looking: an owner in Pune thinks in square feet, a buyer in Berlin thinks in
 * square metres, a farmer thinks in acres or hectares. So the site stores one
 * number and converts at the last moment (spec §2.1 and §6).
 *
 *   · Area is stored in square metres. To keep the number a person typed from
 *     drifting when it is converted back — 120 sq ft must still read as 120 sq
 *     ft tomorrow — the stored value is a whole number of *hundredths* of a
 *     square metre. That is one square metre measured to the nearest 100 cm²,
 *     which is finer than any tape measure used on a house.
 *   · Distance is stored in whole metres, and shown in kilometres or miles.
 *
 * The conversions are the exact international definitions, not rounded-off
 * ones: a square foot is exactly 0.09290304 m², and a mile is exactly
 * 1609.344 m. Using an approximation here is how a plot listed at one acre
 * quietly becomes 0.99 acres on the page.
 */

import { scaleMoney, type Money } from "@/lib/money";
import type { UnitSystem } from "@/lib/region";

/** The four area units the site offers. */
export const AREA_UNITS = ["sqft", "sqm", "acre", "hectare"] as const;
export type AreaUnit = (typeof AREA_UNITS)[number];

/** The two distance units the site offers. */
export const DISTANCE_UNITS = ["km", "mi"] as const;
export type DistanceUnit = (typeof DISTANCE_UNITS)[number];

/** How many hundredths of a square metre make one square metre. */
export const CENTI_SQM_PER_SQM = 100;

/** An area, stored as whole hundredths of a square metre. */
export type Area = {
  readonly centiSqm: number;
};

/** A distance, stored as whole metres. */
export type Distance = {
  readonly metres: number;
};

/** Exactly how many square metres each unit is. No rounded-off constants. */
export const SQUARE_METRES_PER_AREA_UNIT: Readonly<Record<AreaUnit, number>> =
  Object.freeze({
    sqft: 0.09290304,
    sqm: 1,
    acre: 4046.8564224,
    hectare: 10_000,
  });

/** Exactly how many metres each distance unit is. */
export const METRES_PER_DISTANCE_UNIT: Readonly<Record<DistanceUnit, number>> =
  Object.freeze({
    km: 1_000,
    mi: 1_609.344,
  });

/** How each unit is written on the page, singular and plural. */
export const AREA_UNIT_LABELS: Readonly<
  Record<AreaUnit, { readonly one: string; readonly many: string }>
> = Object.freeze({
  sqft: { one: "sq ft", many: "sq ft" },
  sqm: { one: "sq m", many: "sq m" },
  acre: { one: "acre", many: "acres" },
  hectare: { one: "hectare", many: "hectares" },
});

/** How each distance unit is written on the page. */
export const DISTANCE_UNIT_LABELS: Readonly<Record<DistanceUnit, string>> =
  Object.freeze({ km: "km", mi: "mi" });

/** Is this one of the four area units? Used to check a value from a form. */
export function isAreaUnit(value: unknown): value is AreaUnit {
  return (
    typeof value === "string" && (AREA_UNITS as readonly string[]).includes(value)
  );
}

/** Is this one of the two distance units? */
export function isDistanceUnit(value: unknown): value is DistanceUnit {
  return (
    typeof value === "string" &&
    (DISTANCE_UNITS as readonly string[]).includes(value)
  );
}

/** The unit a reader of this kind of listing expects to see first. */
export function defaultAreaUnit(
  units: UnitSystem,
  kind: "building" | "land" = "building",
): AreaUnit {
  if (kind === "land") return units === "imperial" ? "acre" : "hectare";
  return units === "imperial" ? "sqft" : "sqm";
}

/** Kilometres or miles, following the same choice. */
export function defaultDistanceUnit(units: UnitSystem): DistanceUnit {
  return units === "imperial" ? "mi" : "km";
}

/** Build an area from whole hundredths of a square metre. */
export function area(centiSqm: number): Area {
  if (!Number.isSafeInteger(centiSqm)) {
    throw new TypeError(
      "An area is stored as a whole number of hundredths of a square metre",
    );
  }
  return { centiSqm };
}

/** An area somebody typed, in whatever unit they chose. */
export function areaFrom(value: number, unit: AreaUnit): Area {
  if (!Number.isFinite(value)) {
    throw new TypeError("An area must be a real number");
  }
  const squareMetres = value * SQUARE_METRES_PER_AREA_UNIT[unit];
  return area(Math.round(squareMetres * CENTI_SQM_PER_SQM));
}

/** The same area from a plain square-metre figure. */
export function areaFromSquareMetres(squareMetres: number): Area {
  return areaFrom(squareMetres, "sqm");
}

/** This area read out in one unit. Used at the moment of display only. */
export function areaTo(value: Area, unit: AreaUnit): number {
  return (
    value.centiSqm / CENTI_SQM_PER_SQM / SQUARE_METRES_PER_AREA_UNIT[unit]
  );
}

/** This area in square metres, which is how it is stored and compared. */
export function areaInSquareMetres(value: Area): number {
  return value.centiSqm / CENTI_SQM_PER_SQM;
}

/**
 * Convert a typed number straight from one unit to another.
 *
 * This is what the area picker calls on every keystroke: type 1200 in sq ft,
 * switch to sq m, and the number changes under your finger without a round trip
 * to the server (design system §"Area picker").
 */
export function convertArea(
  value: number,
  from: AreaUnit,
  to: AreaUnit,
): number {
  if (!Number.isFinite(value)) {
    throw new TypeError("An area must be a real number");
  }
  if (from === to) return value;
  return (
    (value * SQUARE_METRES_PER_AREA_UNIT[from]) /
    SQUARE_METRES_PER_AREA_UNIT[to]
  );
}

/** Build a distance from whole metres. */
export function distance(metres: number): Distance {
  if (!Number.isSafeInteger(metres)) {
    throw new TypeError("A distance is stored as a whole number of metres");
  }
  return { metres };
}

/** A distance somebody typed or a map measured, in their own unit. */
export function distanceFrom(value: number, unit: DistanceUnit): Distance {
  if (!Number.isFinite(value)) {
    throw new TypeError("A distance must be a real number");
  }
  return distance(Math.round(value * METRES_PER_DISTANCE_UNIT[unit]));
}

/** This distance read out in one unit, for display. */
export function distanceTo(value: Distance, unit: DistanceUnit): number {
  return value.metres / METRES_PER_DISTANCE_UNIT[unit];
}

/** Convert a typed distance straight from one unit to the other. */
export function convertDistance(
  value: number,
  from: DistanceUnit,
  to: DistanceUnit,
): number {
  if (!Number.isFinite(value)) {
    throw new TypeError("A distance must be a real number");
  }
  if (from === to) return value;
  return (
    (value * METRES_PER_DISTANCE_UNIT[from]) / METRES_PER_DISTANCE_UNIT[to]
  );
}

/**
 * How far apart a declared area and a computed one are, as a fraction.
 *
 * A Buy listing shows both the area the owner typed and the area their own
 * drawn boundary works out to. A gap of more than a tenth earns a warning chip
 * on the card (spec §2.3) — said plainly, never hidden.
 */
export const AREA_MISMATCH_THRESHOLD = 0.1;

/** The size of the gap between two areas, as a fraction of the declared one. */
export function areaMismatchRatio(declared: Area, computed: Area): number {
  if (declared.centiSqm === 0) return computed.centiSqm === 0 ? 0 : 1;
  return (
    Math.abs(computed.centiSqm - declared.centiSqm) /
    Math.abs(declared.centiSqm)
  );
}

/** Is the gap big enough to warn about? */
export function isAreaMismatch(
  declared: Area,
  computed: Area,
  threshold: number = AREA_MISMATCH_THRESHOLD,
): boolean {
  return areaMismatchRatio(declared, computed) > threshold;
}

/**
 * The price of one square foot (or metre, or acre) of this listing.
 *
 * Always computed, never typed (spec §2.3). `null` comes back for an area of
 * nothing, because a price per nothing is not a number anybody should print.
 */
export function pricePerAreaUnit(
  total: Money,
  value: Area,
  unit: AreaUnit,
): Money | null {
  const size = areaTo(value, unit);
  if (!Number.isFinite(size) || size <= 0) return null;

  const perUnit = scaleMoney(total, 1, size);
  // A price that rounds away to nothing is not worth printing either.
  if (perUnit.minor === 0 && total.minor !== 0) return null;
  return perUnit;
}
