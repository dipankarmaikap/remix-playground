import type { Database } from "remix/data-table";
import { Auth, type GoodAuth } from "remix/middleware/auth";
import type { Middleware } from "remix/router";
import { Session } from "remix/session";

import type { AuthIdentity } from "../data/identity.ts";
import { deleteExpiredSessions, touchSession } from "../data/sessions.ts";
import { currentRequestMeta } from "../session/request-meta.ts";
import { DEFAULT_SESSION_TTL_MS } from "../session/storage.ts";

/** How often a process sweeps expired rows. */
const DEFAULT_SWEEP_INTERVAL_MS = 60 * 60 * 1000;

export interface SessionActivityOptions {
  /** Sliding lifetime written when a session is touched. */
  ttlMs?: number;
  /** Minimum gap between expired-row sweeps. */
  sweepIntervalMs?: number;
  /** Injectable clock for tests. */
  now?: () => Date;
}

/**
 * Keep `last_seen_at`, IP, user agent, and the sliding expiry fresh for
 * authenticated sessions, and prune expired rows about once an hour.
 *
 * The session store only writes when the session is dirty, so read-only
 * requests need this separate touch. Dirty sessions are written by the store
 * anyway, so they are skipped here to avoid a second UPDATE.
 */
export function trackSessionActivity(
  database: Database,
  options: SessionActivityOptions = {},
): Middleware {
  let ttlMs = options.ttlMs ?? DEFAULT_SESSION_TTL_MS;
  let sweepIntervalMs = options.sweepIntervalMs ?? DEFAULT_SWEEP_INTERVAL_MS;
  let now = options.now ?? (() => new Date());
  let lastSweep = Number.NEGATIVE_INFINITY;

  return async (context, next) => {
    let response = await next();

    let auth = context.get(Auth) as GoodAuth<AuthIdentity> | undefined;
    // Anonymous visits never touch the database; their state stays in the cookie.
    if (!auth?.identity) return response;

    let session = context.get(Session);
    if (session && !session.destroyed && !session.dirty) {
      let { ip, userAgent } = currentRequestMeta();
      await touchSession(database, session.id, {
        userId: auth.identity.id,
        ip,
        userAgent,
        ttlMs,
        now: now(),
      });
    }

    let current = now().getTime();
    if (current - lastSweep >= sweepIntervalMs) {
      lastSweep = current;
      await deleteExpiredSessions(database, now());
    }

    return response;
  };
}
