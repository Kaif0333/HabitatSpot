import type { PostgrestError } from "@supabase/supabase-js";

/**
 * Turning a database answer into either the data or a thrown error.
 *
 * Plain English: the database library never throws — it hands back an object
 * with `data` and `error` and leaves it to us to check. Forgetting that check
 * is how a page ends up rendering "undefined". This helper makes the check
 * impossible to skip.
 *
 * The message we throw carries the database's own wording, which is useful in
 * our logs. It is never shown to a visitor as-is; pages show their own words.
 */
export class DatabaseError extends Error {
  readonly kind = "database" as const;
  readonly code: string | null;
  readonly detail: string | null;

  constructor(operation: string, error: PostgrestError) {
    super(`${operation} failed: ${error.message}`);
    this.name = "DatabaseError";
    this.code = error.code ?? null;
    this.detail = error.details ?? null;
  }
}

/** The rows, or a thrown `DatabaseError` naming what was being done. */
export function unwrap<T>(
  operation: string,
  result: { data: T | null; error: PostgrestError | null },
): T {
  if (result.error) throw new DatabaseError(operation, result.error);
  // A successful read with nothing to show is an empty list, not a failure.
  return (result.data ?? ([] as unknown as T)) as T;
}

/** One row or `null`, for reads that expect at most one. */
export function unwrapMaybe<T>(
  operation: string,
  result: { data: T | null; error: PostgrestError | null },
): T | null {
  if (result.error) throw new DatabaseError(operation, result.error);
  return result.data;
}
