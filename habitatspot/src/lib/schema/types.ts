/**
 * The shapes of the machine-readable data we put on a page.
 *
 * Plain English: alongside the words a person reads, a page carries a small
 * block of data written for machines — search engines, and the answer engines
 * that quote us. It says, in a standard vocabulary, "this is a company, this is
 * its name, this is a job advert, this is where it is".
 *
 * These are types rather than a library on purpose. The build plan (Part 6.1)
 * lists exactly seven things we emit and nothing else; a schema library would
 * make it one line to add an eighth, and the eighth is how a site loses its
 * eligibility for the jobs box.
 */

/** Everything we emit is one of these. */
export type SchemaObject = {
  readonly "@type": string;
  readonly [key: string]: SchemaValue;
};

/** Any value a data block may carry. */
export type SchemaValue =
  | string
  | number
  | boolean
  | null
  | undefined
  | SchemaObject
  | readonly SchemaValue[];

/** A block ready to be printed on a page: the same shape, plus its vocabulary. */
export type SchemaDocument = SchemaObject & { readonly "@context": "https://schema.org" };

/** The one vocabulary we use. Written once so it cannot be mistyped. */
export const SCHEMA_CONTEXT = "https://schema.org" as const;

/**
 * Removes anything empty before the block is printed.
 *
 * A field with nothing behind it is worse than a missing field: it tells a
 * search engine we have an answer when we do not. The founder has not supplied
 * the registered company name yet, for instance, so `legalName` simply is not
 * there until they do — rather than being there and blank.
 */
export function withoutEmptyFields<T extends SchemaObject>(object: T): T {
  const kept: Record<string, SchemaValue> = {};
  for (const [key, value] of Object.entries(object)) {
    if (value === undefined || value === null || value === "") continue;
    if (Array.isArray(value) && value.length === 0) continue;
    kept[key] = value as SchemaValue;
  }
  return kept as unknown as T;
}
