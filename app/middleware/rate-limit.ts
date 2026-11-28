import type { Middleware, NextFunction, RequestContext } from 'remix/router'

export interface RateLimiterOptions {
  /** Maximum requests allowed per key within a window. @default 60 */
  max?: number
  /** Window length in milliseconds. @default 60_000 */
  windowMs?: number
  /** Also key buckets by the submitted (normalized) email address. @default false */
  keyEmail?: boolean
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
  /** Self-reference for callers that expect a `{ middleware }` shape. */
  readonly middleware: Middleware
}

/**
 * In-memory, per-IP rate limiter for the auth endpoints.
 *
 * Note: buckets live in this process only. A multi-replica deployment must
 * replace this Map with shared storage (for example Redis) so limits hold
 * across instances, or configure a shared proxy-level limiter instead.
 */
export function createRateLimiter(options: RateLimiterOptions = {}): RateLimiter {
  let max = options.max ?? 60
  let windowMs = options.windowMs ?? 60_000
  let keyEmail = options.keyEmail ?? false
  let paths = options.paths ?? ['/login', '/register']
  let buckets = new Map<string, { count: number; resetAt: number }>()

  let limiter = async (context: RequestContext, next: NextFunction): Promise<Response> => {
    if (!paths.includes(context.url.pathname)) {
      return next()
    }

    let ip =
      context.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
      context.headers.get('x-real-ip') ||
      'unknown'

    let email = ''
    if (keyEmail) {
      let value = context.get(FormData)?.get('email')
      if (typeof value === 'string') {
        email = value.trim().toLowerCase()
      }
    }

    let key = `${context.url.pathname}:${ip}${email ? `:${email}` : ''}`
    let now = Date.now()
    let bucket = buckets.get(key)

    if (!bucket || now >= bucket.resetAt) {
      bucket = { count: 0, resetAt: now + windowMs }
      buckets.set(key, bucket)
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
  })

  // Object.assign copies a getter's current value into a plain data property,
  // so redefine `size` as a live getter on the finished limiter.
  Object.defineProperty(rateLimiter, 'size', {
    enumerable: true,
    get() {
      return buckets.size
    },
  })

  return Object.assign(rateLimiter, { middleware: rateLimiter })
}
