import type { Cookie } from "remix/cookie";
import type { Database } from "remix/data-table";
import { asyncContext } from "remix/middleware/async-context";
import { auth, createSessionAuthScheme } from "remix/middleware/auth";
import { compression } from "remix/middleware/compression";
import { csp } from "remix/middleware/csp";
import { formData } from "remix/middleware/form-data";
import { logger } from "remix/middleware/logger";
import { methodOverride } from "remix/middleware/method-override";
import { render } from "remix/middleware/render";
import { session } from "remix/middleware/session";
import { staticFiles } from "remix/middleware/static";
import { createRouter, type RouterContext } from "remix/router";
import type { SessionStorage } from "remix/session";

import controller from "./actions/controller.tsx";
import appController from "./actions/app/controller.tsx";
import clientsController from "./actions/app/clients/controller.tsx";
import dashboardController from "./actions/app/dashboard/controller.tsx";
import organizationsController from "./actions/app/organizations/controller.tsx";
import newOrganizationController from "./actions/app/organizations/new/controller.tsx";
import membersController from "./actions/app/settings/members/controller.tsx";
import organizationPreferencesController from "./actions/app/settings/organization/preferences/controller.tsx";
import organizationProfileController from "./actions/app/settings/organization/profile/controller.tsx";
import profileController from "./actions/app/settings/profile/controller.tsx";
import passwordController from "./actions/app/settings/security/password/controller.tsx";
import securitySessionsController from "./actions/app/settings/security/sessions/controller.tsx";
import invitationsController from "./actions/invitations/controller.tsx";
import loginController from "./actions/login/controller.tsx";
import { renderNotFound } from "./actions/not-found.tsx";
import registerController from "./actions/register/controller.tsx";
import { assets } from "./assets.ts";
import { appConfig } from "./config.ts";
import { db } from "./db.ts";
import { resolveIdentity, type AuthIdentity } from "./data/identity.ts";
import { csrfForUnsafeRequests } from "./middleware/csrf.ts";
import { databaseContext, loadDatabase } from "./middleware/database.ts";
import {
  createRateLimiter,
  type RateLimiterOptions,
} from "./middleware/rate-limit.ts";
import {
  trackSessionActivity,
  type SessionActivityOptions,
} from "./middleware/session-activity.ts";
import { routes } from "./routes.ts";
import {
  createAppSessionStorage,
  SESSION_TTL_MS,
  sessionCookie as defaultSessionCookie,
} from "./session/index.ts";
import { sessionRequestMeta } from "./session/request-meta.ts";
import { redactInvitationTokens } from "./utils/logging.ts";

interface SessionAuth {
  userId: string;
  organizationId?: string;
}

export interface CreateAppRouterOptions {
  /** Rate-limit configuration for /login and /register. */
  rateLimit?: RateLimiterOptions;
  sessionCookie?: Cookie;
  sessionStorage?: SessionStorage;
  /** Activity tracking for authenticated sessions; TTL defaults to the store's. */
  sessionActivity?: SessionActivityOptions;
  /** Client-facing origin for the CSRF origin check; defaults to PUBLIC_ORIGIN. */
  csrfOrigin?: string;
  /** Database placed on request context; defaults to the application connection. */
  database?: Database;
  /**
   * Allow the browser HMR event stream in the CSP. Defaults to
   * `REMIX_NODE_HMR=1`, which `npm run hmr` sets in the app process.
   */
  hmr?: boolean;
}

export function createAppRouter(options: CreateAppRouterOptions = {}) {
  let rateLimiter = createRateLimiter(options.rateLimit);
  let sessionCookie = options.sessionCookie ?? defaultSessionCookie;
  let database = options.database ?? db;
  let sessionStorage =
    options.sessionStorage ?? createAppSessionStorage(database);
  let csrfOrigin = options.csrfOrigin ?? appConfig.publicOrigin;
  let isHmr = options.hmr ?? process.env.REMIX_NODE_HMR === "1";
  let hmrOrigin = `http://127.0.0.1:${appConfig.hmrPort}`;

  let router = createRouter({
    defaultHandler(context) {
      return renderNotFound(context);
    },
    middleware: [
      // Runs first so the session store can read the request for IP and
      // user-agent when it writes an authenticated session row.
      sessionRequestMeta(),
      logger({
        // Invitation links are bearer tokens; strip them before they reach
        // stdout or a proxy's access log.
        log(message) {
          console.log(redactInvitationTokens(message));
        },
      }),
      compression(),
      staticFiles("./public", {
        index: false,
        cacheControl: "public, max-age=3600",
      }),
      loadDatabase(database),
      // Reject throttled unsafe requests before parsing a potentially large body.
      rateLimiter,
      formData(),
      // Let plain HTML forms reach the conventional PUT/DELETE resource routes.
      methodOverride(),
      session(sessionCookie, sessionStorage),
      auth({
        schemes: [
          createSessionAuthScheme<AuthIdentity, SessionAuth>({
            read(currentSession) {
              return currentSession.get("auth") as SessionAuth | null;
            },
            async verify(value, context) {
              return resolveIdentity(
                context.get(databaseContext),
                value.userId,
                value.organizationId,
              );
            },
            invalidate(currentSession) {
              currentSession.unset("auth");
            },
          }),
        ],
      }),
      // Keep last_seen_at / IP / user agent fresh for authenticated sessions.
      // The TTL matches the store so cookie and row expire together.
      trackSessionActivity(database, {
        ttlMs: SESSION_TTL_MS,
        ...options.sessionActivity,
      }),
      // Browsers used with this app always send Origin/Referer on POSTs. Tests
      // add an explicit Origin header for unsafe requests.
      csrfForUnsafeRequests({ origin: csrfOrigin }),
      asyncContext(),
      csp({
        policy({ nonce }) {
          return {
            defaultSrc: ["'self'"],
            scriptSrc: ["'self'", `'nonce-${nonce}'`],
            styleSrc: [
              "'self'",
              "https://fonts.googleapis.com",
              `'nonce-${nonce}'`,
            ],
            fontSrc: ["'self'", "https://fonts.gstatic.com"],
            // The HMR client is an EventSource on the separate event port, which
            // is cross-origin from the page (`'self'` is not enough).
            connectSrc: ["'self'", ...(isHmr ? [hmrOrigin] : [])],
            imgSrc: ["'self'", "data:"],
            objectSrc: ["'none'"],
            baseUri: ["'self'"],
            formAction: ["'self'"],
            frameAncestors: ["'none'"],
          };
        },
      }),
      render({
        assets,
        onError(error) {
          console.error("Render error:", error);
        },
      }),
    ],
  });

  router.map(routes, controller);
  router.map(routes.app, appController);
  router.map(routes.app.clients, clientsController);
  router.map(routes.app.dashboard, dashboardController);
  router.map(routes.app.organizations, organizationsController);
  router.map(routes.app.organizations.new, newOrganizationController);
  router.map(routes.app.settings.profile, profileController);
  router.map(
    routes.app.settings.organization.profile,
    organizationProfileController,
  );
  router.map(
    routes.app.settings.organization.preferences,
    organizationPreferencesController,
  );
  router.map(routes.app.settings.members, membersController);
  router.map(routes.app.settings.security.sessions, securitySessionsController);
  router.map(routes.app.settings.security.password, passwordController);
  router.map(routes.login, loginController);
  router.map(routes.register, registerController);
  router.map(routes.invitations, invitationsController);

  return Object.assign(router, { rateLimiter });
}

export const router = createAppRouter();

export type AppContext = RouterContext<typeof router>;

declare module "remix" {
  interface RouterTypes {
    context: AppContext;
  }
}
