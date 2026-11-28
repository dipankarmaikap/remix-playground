import type { Cookie } from 'remix/cookie'
import { auth, createSessionAuthScheme } from 'remix/middleware/auth'
import { csrf } from 'remix/middleware/csrf'
import { formData } from 'remix/middleware/form-data'
import { render } from 'remix/middleware/render'
import { session } from 'remix/middleware/session'
import { staticFiles } from 'remix/middleware/static'
import { createRouter, type Middleware, type RouterContext } from 'remix/router'
import type { SessionStorage } from 'remix/session'

import controller from './actions/controller.tsx'
import loginController from './actions/login/controller.tsx'
import registerController from './actions/register/controller.tsx'
import { assets } from './assets.ts'
import { appConfig } from './config.ts'
import { findUserById, type User } from './data/users.ts'
import { createRateLimiter, type RateLimiterOptions } from './middleware/rate-limit.ts'
import { routes } from './routes.ts'
import { sessionCookie as defaultSessionCookie, sessionStorage as defaultSessionStorage } from './session.ts'

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS'])

export interface CreateAppRouterOptions {
  /** Rate-limit configuration for /login and /register. */
  rateLimit?: RateLimiterOptions
  /** Override the session cookie (for example, in tests). */
  sessionCookie?: Cookie
  /** Override the session storage (for example, with memory storage in tests). */
  sessionStorage?: SessionStorage
  /** Client-facing origin for the CSRF origin check; defaults to PUBLIC_ORIGIN. */
  csrfOrigin?: string
}

/** Build a fresh router and its own rate limiter. */
export function createAppRouter(options: CreateAppRouterOptions = {}) {
  let rateLimiter = createRateLimiter(options.rateLimit)
  let sessionCookie = options.sessionCookie ?? defaultSessionCookie
  let sessionStorage = options.sessionStorage ?? defaultSessionStorage
  let csrfOrigin = options.csrfOrigin ?? appConfig.publicOrigin

  // csrf() creates a session token on every request it runs. Only unsafe
  // requests need validation, and form pages create their own token through
  // getCsrfToken(), so skipping safe methods here keeps guest pages and assets
  // cookie-free.
  const validateCsrf = csrf({
    allowMissingOrigin: false,
    ...(csrfOrigin ? { origin: csrfOrigin } : {}),
  })
  let csrfForUnsafeRequests: Middleware = (context, next) => {
    if (SAFE_METHODS.has(context.method.toUpperCase())) return next()
    return validateCsrf(context, next)
  }

  let router = createRouter({
    middleware: [
      staticFiles('./public', { index: false }),
      // Reject throttled unsafe requests before parsing a potentially large body.
      rateLimiter,
      formData(),
      session(sessionCookie, sessionStorage),
      auth({
        schemes: [
          createSessionAuthScheme<User, { userId: string }>({
            read(currentSession) {
              return currentSession.get('auth') as { userId: string } | null
            },
            verify(value) {
              return findUserById(value.userId) ?? null
            },
            invalidate(currentSession) {
              currentSession.unset('auth')
            },
          }),
        ],
      }),
      // Browsers used with this app always send Origin/Referer on POSTs. Tests
      // add an explicit Origin header for unsafe requests.
      csrfForUnsafeRequests,
      render({ assets }),
    ],
  })

  router.map(routes, controller)
  router.map(routes.login, loginController)
  router.map(routes.register, registerController)

  return Object.assign(router, { rateLimiter })
}

export const router = createAppRouter()

export type AppContext = RouterContext<typeof router>

declare module 'remix' {
  interface RouterTypes {
    context: AppContext
  }
}
