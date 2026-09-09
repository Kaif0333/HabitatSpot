import type { SchemaDocument } from "./types";

/**
 * The one component that prints machine-readable data onto a page.
 *
 * Plain English: nothing on this site hand-types a block of search-engine data
 * into a page. A page asks a builder for the block — `organizationSchema()`,
 * `breadcrumbSchema(...)` — and hands it to this component, which prints it.
 * That is what keeps the list of what we emit down to the seven things the
 * build plan allows, and what stops a stray quotation mark in a listing title
 * from breaking the page.
 *
 * Two safety details worth knowing:
 *
 *  · Anything that could close the surrounding script early is written as an
 *    escape instead. A listing called `</script>` is a real thing somebody will
 *    try one day, and it must be a harmless string rather than the end of the
 *    block.
 *  · The data is printed on the server, inside the first response. A search
 *    engine that has to run scripts before it sees the block may process it
 *    late, or not at all.
 */

/** Characters that must never reach the page as themselves. */
const UNSAFE = /[<>&\u2028\u2029]/g;

/** What each of them is written as instead. */
const ESCAPED: Record<string, string> = {
  "<": "\\u003c",
  ">": "\\u003e",
  "&": "\\u0026",
  // The two invisible line separators, which some readers treat as the end of
  // a line of code even in the middle of a piece of text.
  ["\u2028"]: "\\u2028",
  ["\u2029"]: "\\u2029",
};

function safeJson(document: SchemaDocument | readonly SchemaDocument[]): string {
  return JSON.stringify(document).replace(UNSAFE, (character) => ESCAPED[character] ?? character);
}

export type JsonLdProps = {
  /** One block, or several. Anything null is dropped, so a caller may pass a maybe. */
  data: SchemaDocument | readonly (SchemaDocument | null)[] | null;
  /**
   * A name for this block, used as the element's id. Helps when reading the
   * page source and when a test looks for one particular block.
   */
  id?: string;
};

export function JsonLd({ data, id }: JsonLdProps) {
  if (!data) return null;

  const blocks = (Array.isArray(data) ? data : [data]).filter(
    (block): block is SchemaDocument => block !== null,
  );
  if (blocks.length === 0) return null;

  return (
    <script
      type="application/ld+json"
      id={id}
      // The content is built by our own typed builders and escaped above; it
      // never contains anything a visitor typed without going through both.
      dangerouslySetInnerHTML={{ __html: safeJson(blocks.length === 1 ? blocks[0]! : blocks) }}
    />
  );
}

export default JsonLd;
