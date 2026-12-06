import type { Database } from "remix/data-table";
import { Auth, type GoodAuth } from "remix/middleware/auth";
import type { Middleware } from "remix/router";
import { Session } from "remix/session";

import type { AuthIdentity } from "../data/identity.ts";
import { touchSession } from "../data/sessions.ts";
import { currentRequestMeta } from "../session/request-meta.ts";

/**
 * Keep `last_seen_at`, IP, and user agent fresh for authenticated sessions.
 * The session store only writes when the session is dirty, so read-only
 * requests need this separate touch.
 */
export function trackSessionActivity(database: Database): Middleware {
  return async (context, next) => {
    let response = await next();

    let session = context.get(Session);
    if (!session || session.destroyed) return response;

    let auth = context.get(Auth) as GoodAuth<AuthIdentity> | undefined;
    if (!auth?.identity) return response;

    let { ip, userAgent } = currentRequestMeta();
    await touchSession(database, session.id, {
      userId: auth.identity.id,
      ip,
      userAgent,
    });
    return response;
  };
}
