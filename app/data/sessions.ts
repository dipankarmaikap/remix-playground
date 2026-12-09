import type { Database } from "remix/data-table";
import { and, eq, gt, lte, ne } from "remix/data-table";

import { summarizeUserAgent } from "../utils/user-agent.ts";
import { sessions, type SessionRow } from "./tables.ts";

export const DEFAULT_SESSION_LIMIT = 100;

export interface SessionSummary {
  id: string;
  device: string;
  kind: "desktop" | "mobile";
  ip: string | null;
  userAgent: string | null;
  createdAt: string;
  lastSeenAt: string;
  current: boolean;
}

/**
 * List the signed-in user's still-valid sessions. Expired rows are excluded so
 * the Security page never advertises a dead session; the sweep in
 * `app/middleware/session-activity.ts` removes them for good.
 */
export async function listSessionsForUser(
  db: Database,
  userId: string,
  options: { limit?: number; now?: Date } = {},
): Promise<SessionRow[]> {
  let limit = options.limit ?? DEFAULT_SESSION_LIMIT;
  let now = (options.now ?? new Date()).toISOString();
  return db
    .query(sessions)
    .where(and(eq(sessions.user_id, userId), gt(sessions.expires_at, now)))
    .orderBy(sessions.last_seen_at, "desc")
    .limit(limit)
    .all();
}

/**
 * Record activity on an existing session and slide its expiry forward. Uses
 * updateMany because the row may not exist yet on the login request (the
 * storage insert runs after the response is built); a missing row is a no-op
 * rather than a crash.
 */
export async function touchSession(
  db: Database,
  id: string,
  input: {
    userId: string;
    ip: string | null;
    userAgent: string | null;
    ttlMs: number;
    /**
     * Skip the write when the row was already touched this recently. The
     * predicate lives in SQL so a busy session does not need an extra read.
     */
    minIntervalMs?: number;
    now?: Date;
  },
): Promise<boolean> {
  let current = input.now ?? new Date();
  let minIntervalMs = input.minIntervalMs ?? 0;
  let result = await db.updateMany(
    sessions,
    {
      ip: input.ip,
      user_agent: input.userAgent,
      last_seen_at: current.toISOString(),
      expires_at: new Date(current.getTime() + input.ttlMs).toISOString(),
    },
    {
      where: and(
        eq(sessions.id, id),
        eq(sessions.user_id, input.userId),
        ...(minIntervalMs > 0
          ? [
              lte(
                sessions.last_seen_at,
                new Date(current.getTime() - minIntervalMs).toISOString(),
              ),
            ]
          : []),
      ),
    },
  );
  return result.affectedRows > 0;
}

/** Revoke one session only when it belongs to the signed-in user. */
export async function deleteSessionForUser(
  db: Database,
  id: string,
  userId: string,
): Promise<boolean> {
  let result = await db.deleteMany(sessions, {
    where: { id, user_id: userId },
  });
  return result.affectedRows > 0;
}

/**
 * Sign out every other live device while keeping the current session. Expired
 * rows are left for the sweep so the returned count matches the list the user
 * just saw.
 */
export async function deleteOtherSessionsForUser(
  db: Database,
  userId: string,
  currentSessionId: string,
  now = new Date(),
): Promise<number> {
  let result = await db.deleteMany(sessions, {
    where: and(
      { user_id: userId },
      ne(sessions.id, currentSessionId),
      gt(sessions.expires_at, now.toISOString()),
    ),
  });
  return result.affectedRows;
}

export async function deleteAllSessionsForUser(
  db: Database,
  userId: string,
): Promise<number> {
  let result = await db.deleteMany(sessions, { where: { user_id: userId } });
  return result.affectedRows;
}

export async function deleteExpiredSessions(
  db: Database,
  now = new Date(),
): Promise<number> {
  let result = await db.deleteMany(sessions, {
    where: lte(sessions.expires_at, now.toISOString()),
  });
  return result.affectedRows;
}

/**
 * Coarse device class for the row icon. Like `summarizeUserAgent`, this is a
 * display hint only: phones and tablets get the mobile icon, everything else
 * (including an unknown agent) gets the desktop one.
 */
function sessionKind(userAgent: string | null): "desktop" | "mobile" {
  return userAgent && /iPhone|iPad|iPod|Android|Mobile/i.test(userAgent)
    ? "mobile"
    : "desktop";
}

export function summarizeSession(
  row: SessionRow,
  currentSessionId: string,
): SessionSummary {
  return {
    id: row.id,
    device: summarizeUserAgent(row.user_agent),
    kind: sessionKind(row.user_agent),
    ip: row.ip,
    userAgent: row.user_agent,
    createdAt: row.created_at,
    lastSeenAt: row.last_seen_at,
    current: row.id === currentSessionId,
  };
}
