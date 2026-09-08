/**
 * The database settings, read in one place and checked out loud.
 *
 * Plain English: the site needs three settings to talk to the database — the
 * project address, a public key that is safe in a browser, and a full-rights
 * key that must never leave the server. If one is missing we say exactly which
 * one, by name, instead of failing later with a confusing message.
 *
 * Why the values are written out longhand below: the build tool replaces
 * `process.env.NEXT_PUBLIC_...` with the real text only when it is written
 * exactly like that. `process.env[someVariable]` would silently become empty in
 * the browser, so we never do that here.
 */

/** The project address, e.g. `https://abcdefgh.supabase.co`. Safe in a browser. */
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;

/** The public key. Safe in a browser: every table denies by default. */
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

/** The full-rights key. Server only — see `service.ts` for the guard. */
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

/** A missing setting names itself, so nobody has to guess. */
function required(value: string | undefined, name: string): string {
  if (!value) {
    throw new Error(
      `${name} is not set. Copy .env.example to .env.local and fill it in, or add the value to the hosting project's environment settings.`,
    );
  }
  return value;
}

/** The project address. Throws with the setting's name if it is missing. */
export function supabaseUrl(): string {
  return required(SUPABASE_URL, "NEXT_PUBLIC_SUPABASE_URL");
}

/** The public key. Throws with the setting's name if it is missing. */
export function supabaseAnonKey(): string {
  return required(SUPABASE_ANON_KEY, "NEXT_PUBLIC_SUPABASE_ANON_KEY");
}

/** The full-rights key. Only `service.ts` may call this. */
export function supabaseServiceRoleKey(): string {
  return required(SUPABASE_SERVICE_ROLE_KEY, "SUPABASE_SERVICE_ROLE_KEY");
}

/**
 * The short project reference (the first part of the project address).
 * Used by tooling and logs; never used to authorise anything.
 */
export function supabaseProjectRef(): string | null {
  if (!SUPABASE_URL) return null;
  try {
    return new URL(SUPABASE_URL).hostname.split(".")[0] ?? null;
  } catch {
    return null;
  }
}
