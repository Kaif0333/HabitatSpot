/**
 * The two refusals the data layer can give.
 *
 * Plain English: they are deliberately separate, because they mean different
 * things to a visitor. "Not signed in" means *sign in and try again*, and the
 * page sends the person to the sign-in screen. "Not allowed" means *signing in
 * again will not help*, and the page says so plainly.
 *
 * Neither message ever says whether the thing being asked for exists. Telling
 * a stranger "that listing exists but is not yours" is itself a small leak.
 */

/** Nobody is signed in, or the session has expired. */
export class UnauthenticatedError extends Error {
  readonly kind = "unauthenticated" as const;

  constructor(message = "You need to be signed in to do that.") {
    super(message);
    this.name = "UnauthenticatedError";
  }
}

/** Somebody is signed in, but this is not theirs to see or change. */
export class ForbiddenError extends Error {
  readonly kind = "forbidden" as const;

  constructor(message = "You do not have access to that.") {
    super(message);
    this.name = "ForbiddenError";
  }
}

/** True when the refusal was "not signed in". */
export function isUnauthenticated(error: unknown): error is UnauthenticatedError {
  return error instanceof UnauthenticatedError;
}

/** True when the refusal was "not allowed". */
export function isForbidden(error: unknown): error is ForbiddenError {
  return error instanceof ForbiddenError;
}
