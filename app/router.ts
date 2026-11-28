import type { Database } from "remix/data-table";
import type { Cookie } from "remix/cookie";
import { auth, createSessionAuthScheme } from "remix/middleware/auth";
import { compression } from "remix/middleware/compression";
import { formData } from "remix/middleware/form-data";
import { logger } from "remix/middleware/logger";
import { render } from "remix/middleware/render";
import { session } from "remix/middleware/session";
import { staticFiles } from "remix/middleware/static";
import { createRouter, type RouterContext } from "remix/router";
import type { SessionStorage } from "remix/session";

import controller from "./actions/controller.tsx";
import loginController from "./actions/login/controller.tsx";
import registerController from "./actions/register/controller.tsx";
import { assets } from "./assets.ts";
import { appConfig } from "./config.ts";
import { findUserById } from "./data/users.ts";
import type { User } from "./data/tables.ts";
import { csrfForUnsafeRequests } from "./middleware/csrf.ts";
import { databaseContext, loadDatabase } from "./middleware/database.ts";
import {
  createRateLimiter,
  type RateLimiterOptions,
} from "./middleware/rate-limit.ts";
import { routes } from "./routes.ts";
import {
  sessionCookie as defaultSessionCookie,
  sessionStorage as defaultSessionStorage,
} from "./session/index.ts";

export interface CreateAppRouterOptions {
  /** Rate-limit configuration for /login and /register. */
  rateLimit?: RateLimiterOptions;
  sessionCookie?: Cookie;
  sessionStorage?: SessionStorage;
  /** Client-facing origin for the CSRF origin check; defaults to PUBLIC_ORIGIN. */
  csrfOrigin?: string;
  /** Database placed on request context; defaults to the application connection. */
  database?: Database;
}

export function createAppRouter(options: CreateAppRouterOptions = {}) {
  let rateLimiter = createRateLimiter(options.rateLimit);
  let sessionCookie = options.sessionCookie ?? defaultSessionCookie;
  let sessionStorage = options.sessionStorage ?? defaultSessionStorage;
  let csrfOrigin = options.csrfOrigin ?? appConfig.publicOrigin;

  let router = createRouter({
    middleware: [
      logger(),
      compression(),
      staticFiles("./public", {
        index: false,
        cacheControl: "public, max-age=3600",
      }),
      loadDatabase(options.database),
      // Reject throttled unsafe requests before parsing a potentially large body.
      rateLimiter,
      formData(),
      session(sessionCookie, sessionStorage),
      auth({
        schemes: [
          createSessionAuthScheme<User, { userId: string }>({
            read(currentSession) {
              return currentSession.get("auth") as { userId: string } | null;
            },
            async verify(value, context) {
              return (
                (await findUserById(
                  context.get(databaseContext),
                  value.userId,
                )) ?? null
              );
            },
            invalidate(currentSession) {
              currentSession.unset("auth");
            },
          }),
        ],
      }),
      // Browsers used with this app always send Origin/Referer on POSTs. Tests
      // add an explicit Origin header for unsafe requests.
      csrfForUnsafeRequests({ origin: csrfOrigin }),
      render({ assets }),
    ],
  });

  router.map(routes, controller);
  router.map(routes.login, loginController);
  router.map(routes.register, registerController);

  return Object.assign(router, { rateLimiter });
}

export const router = createAppRouter();

type AppContext = RouterContext<typeof router>;

declare module "remix" {
  interface RouterTypes {
    context: AppContext;
  }
}
