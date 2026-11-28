import type { Middleware, NextFunction, RequestContext } from 'remix/router'

export interface RateLimiterOptions {
  /** Maximum requests allowed per key within a window. @default 60 */
  max?: number
  /** Window length in milliseconds. @default 60_000 */
  windowMs?: number
  /** Maximum number of buckets kept in memory. @default 10_000 */
  maxBuckets?: number
  /** Pathnames to throttle. @default ['/login', '/register'] */
  paths?: readonly string[]
}

export type RateLimiter = Middleware & {
  /** Drop all in-memory buckets (useful for tests and manual resets). */
  reset(): void
  /** Alias for reset(). */
  clear(): void
  /** Number of active buckets. */
  readonly size: number
  /** Buckets evicted because the cap was reached. */
  readonly evictions: number
  /** Self-reference for callers that expect a `{ middleware }` shape. */
  readonly middleware: Middleware
}

const UNSAFE_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE'])

/**
 * In-memory, per-client rate limiter for the auth endpoints.
 *
 * The client address comes only from `x-client-address`, which the Node adapter
 * sets from the connection (or from headers a trusted proxy overwrote when
 * TRUST_PROXY is enabled). Forwarded headers sent by clients are never read.
 * Calls made without the adapter (for example, direct `router.fetch` in tests)
 * share a single `direct` bucket; use a platform limiter in front of the app if
 * per-client limits are needed there.
 *
 * Buckets live in this process only. A multi-replica deployment must replace
 * this Map with shared storage (for example Redis) so limits hold across
 * instances, or configure a shared proxy-level limiter instead.
 */
export function createRateLimiter(options: RateLimiterOptions = {}): RateLimiter {
  let max = options.max ?? 60
  let windowMs = options.windowMs ?? 60_000
  let maxBuckets = Math.max(1, options.maxBuckets ?? 10_000)
  let paths = options.paths ?? ['/login', '/register']
  let buckets = new Map<string, { count: number; resetAt: number }>()
  let evictions = 0

  function sweep(now: number) {
    for (let [key, bucket] of buckets) {
      if (now >= bucket.resetAt) {
        buckets.delete(key)
      }
    }
  }

  function clientAddress(context: RequestContext): string {
    return context.headers.get('x-client-address')?.trim() || 'direct'
  }

  let limiter = async (context: RequestContext, next: NextFunction): Promise<Response> => {
    if (!paths.includes(context.url.pathname) || !UNSAFE_METHODS.has(context.method.toUpperCase())) {
      return next()
    }

    let now = Date.now()
    sweep(now)

    let key = `${context.url.pathname}:${clientAddress(context)}`
    let bucket = buckets.get(key)

    if (!bucket || now >= bucket.resetAt) {
      bucket = { count: 0, resetAt: now + windowMs }
      buckets.set(key, bucket)
      if (buckets.size > maxBuckets) {
        // Map iterates in insertion order, so the first key is the oldest.
        let oldest = buckets.keys().next().value
        if (oldest !== undefined) {
          buckets.delete(oldest)
          evictions += 1
        }
      }
    }

    bucket.count += 1
    if (bucket.count > max) {
      let retryAfter = Math.max(1, Math.ceil((bucket.resetAt - now) / 1000))
      return new Response('Too many requests. Try again later.', {
        status: 429,
        headers: {
          'Cache-Control': 'no-store',
          'Retry-After': String(retryAfter),
        },
      })
    }

    return next()
  }

  let rateLimiter = Object.assign(limiter, {
    reset() {
      buckets.clear()
    },
    clear() {
      buckets.clear()
    },
    get size() {
      return buckets.size
    },
    get evictions() {
      return evictions
    },
  })

  // Object.assign copies a getter's current value into a plain data property,
  // so redefine the live getters on the finished limiter.
  Object.defineProperty(rateLimiter, 'size', {
    enumerable: true,
    get() {
      return buckets.size
    },
  })
  Object.defineProperty(rateLimiter, 'evictions', {
    enumerable: true,
    get() {
      return evictions
    },
  })

  return Object.assign(rateLimiter, { middleware: rateLimiter })
}
