import type { Middleware, NextFunction, RequestContext } from "remix/router";

import { getClientAddress } from "./client-address.ts";

// Defaults are applied in createRateLimiter below.
export interface RateLimiterOptions {
  max?: number;
  windowMs?: number;
  maxBuckets?: number;
  paths?: readonly string[];
}

export type RateLimiter = Middleware & {
  reset(): void;
  readonly size: number;
  readonly evictions: number;
};

const UNSAFE_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

/**
 * In-memory, per-client rate limiter for the auth endpoints. The client
 * address comes only from the Node adapter (`setClientAddress()`); request
 * headers are never read, so a caller cannot mint buckets with a forwarded
 * header. Adapter-less calls (e.g. `router.fetch` in tests) share one
 * `direct` bucket. Buckets are process-local: multi-replica deployments need
 * shared storage or a proxy-level limiter.
 */

export function createRateLimiter(
  options: RateLimiterOptions = {},
): RateLimiter {
  let max = options.max ?? 60;
  let windowMs = options.windowMs ?? 60_000;
  let maxBuckets = Math.max(1, options.maxBuckets ?? 10_000);
  let paths = options.paths ?? ["/login", "/register"];
  let buckets = new Map<string, { count: number; resetAt: number }>();
  let evictions = 0;

  function sweep(now: number) {
    for (let [key, bucket] of buckets) {
      if (now >= bucket.resetAt) {
        buckets.delete(key);
      }
    }
  }

  function clientAddress(context: RequestContext): string {
    return getClientAddress(context.request) ?? "direct";
  }

  let limiter = async (
    context: RequestContext,
    next: NextFunction,
  ): Promise<Response> => {
    if (
      !paths.includes(context.url.pathname) ||
      !UNSAFE_METHODS.has(context.method.toUpperCase())
    ) {
      return next();
    }

    let now = Date.now();
    sweep(now);

    let key = `${context.url.pathname}:${clientAddress(context)}`;
    let bucket = buckets.get(key);

    if (!bucket || now >= bucket.resetAt) {
      bucket = { count: 0, resetAt: now + windowMs };
      buckets.set(key, bucket);
      if (buckets.size > maxBuckets) {
        // Map iterates in insertion order, so the first key is the oldest.
        let oldest = buckets.keys().next().value;
        if (oldest !== undefined) {
          buckets.delete(oldest);
          evictions += 1;
        }
      }
    }

    bucket.count += 1;
    if (bucket.count > max) {
      let retryAfter = Math.max(1, Math.ceil((bucket.resetAt - now) / 1000));
      return new Response("Too many requests. Try again later.", {
        status: 429,
        headers: {
          "Cache-Control": "no-store",
          "Retry-After": String(retryAfter),
        },
      });
    }

    return next();
  };

  let rateLimiter = Object.assign(limiter, {
    reset() {
      buckets.clear();
    },
  });

  Object.defineProperties(rateLimiter, {
    size: {
      enumerable: true,
      get() {
        return buckets.size;
      },
    },
    evictions: {
      enumerable: true,
      get() {
        return evictions;
      },
    },
  });

  return rateLimiter as RateLimiter;
}
