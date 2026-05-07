/**
 * Result<T, E> — predictable failures should be values, not exceptions.
 *
 * We re-export `neverthrow`'s API under our own names so the rest of
 * the codebase imports from `@/lib/result` and we can swap the impl later.
 *
 * Exceptions are reserved for genuinely unexpected failures
 * (programmer error, infrastructure outage we can't recover from).
 */
import { ok, err, Result, ResultAsync, errAsync, okAsync } from "neverthrow";

export type { Result, ResultAsync };
export { ok, err, errAsync, okAsync };

/**
 * Standard error shape for API routes. Always discriminated by `kind`.
 */
export type ApiError =
  | { kind: "validation"; message: string; issues?: Record<string, string[]> }
  | { kind: "rate_limited"; message: string; retryAfter?: number }
  | { kind: "not_found"; message: string }
  | { kind: "upstream"; message: string; service: string }
  | { kind: "internal"; message: string };

export function apiErr(kind: ApiError["kind"], message: string, extra?: Partial<ApiError>): ApiError {
  return { kind, message, ...(extra as Record<string, unknown>) } as ApiError;
}

export function statusForError(e: ApiError): number {
  switch (e.kind) {
    case "validation":
      return 400;
    case "rate_limited":
      return 429;
    case "not_found":
      return 404;
    case "upstream":
      return 502;
    case "internal":
      return 500;
  }
}
