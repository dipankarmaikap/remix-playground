import { csrf } from "remix/middleware/csrf";
import type { Middleware } from "remix/router";

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

/**
 * Validate CSRF tokens and provenance only on unsafe requests.
 *
 * This intentionally diverges from stock `csrf()` middleware, which runs on
 * every request and creates a synchronizer token in the session during safe
 * reads. Form pages in this app mint their own token via `getCsrfToken()`, so
 * skipping safe methods here preserves the invariant that anonymous GETs stay
 * cookie-free (no session token is created unless a form/page explicitly needs
 * one). Unsafe requests still go through stock `csrf()` validation with
 * required Origin/Referer provenance headers.
 */
export function csrfForUnsafeRequests(
  options: { origin?: string } = {},
): Middleware {
  let validate = csrf({
    allowMissingOrigin: false,
    ...(options.origin ? { origin: options.origin } : {}),
  });

  return (context, next) => {
    if (SAFE_METHODS.has(context.request.method.toUpperCase())) return next();
    return validate(context, next);
  };
}
