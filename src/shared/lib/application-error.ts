export type ErrorCode =
  | "validation"
  | "unauthenticated"
  | "not_found"
  | "conflict"
  | "rate_limited"
  | "unavailable"
  | "too_large";

/** Business failures are independent of their HTTP representation. */
export class ApplicationError extends Error {
  constructor(
    message: string,
    public readonly code: ErrorCode = "validation",
  ) {
    super(message);
    this.name = "ApplicationError";
  }
}
