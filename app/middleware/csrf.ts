import { csrf } from "remix/middleware/csrf";
import type { Middleware } from "remix/router";

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

/**
 * Validate CSRF tokens and provenance only on unsafe requests.
 *
 * csrf() creates a session token on every request it runs, but form pages mint
 * their own token through getCsrfToken(). Skipping safe methods here keeps
 * guest pages and assets cookie-free. Provenance headers are required because
 * browsers used with this app always send Origin/Referer on unsafe requests.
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
