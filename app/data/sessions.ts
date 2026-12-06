import type { Database } from "remix/data-table";
import { and, lte, ne } from "remix/data-table";

import { summarizeUserAgent } from "../utils/user-agent.ts";
import { sessions, type SessionRow } from "./tables.ts";

export const DEFAULT_SESSION_LIMIT = 100;

export interface SessionSummary {
  id: string;
  device: string;
  ip: string | null;
  userAgent: string | null;
  createdAt: string;
  lastSeenAt: string;
  current: boolean;
}

export async function findSession(
  db: Database,
  id: string,
): Promise<SessionRow | undefined> {
  return (await db.findOne(sessions, { where: { id } })) ?? undefined;
}

export async function listSessionsForUser(
  db: Database,
  userId: string,
  options: { limit?: number } = {},
): Promise<SessionRow[]> {
  let limit = options.limit ?? DEFAULT_SESSION_LIMIT;
  return db
    .query(sessions)
    .where({ user_id: userId })
    .orderBy(sessions.last_seen_at, "desc")
    .limit(limit)
    .all();
}

/**
 * Record activity on an existing session. Uses updateMany because the row may
 * not exist yet on the login request (the storage insert runs after the
 * response is built); a missing row is a no-op rather than a crash.
 */
export async function touchSession(
  db: Database,
  id: string,
  input: {
    userId: string;
    ip: string | null;
    userAgent: string | null;
    now?: Date;
  },
): Promise<boolean> {
  let now = (input.now ?? new Date()).toISOString();
  let result = await db.updateMany(
    sessions,
    {
      ip: input.ip,
      user_agent: input.userAgent,
      last_seen_at: now,
    },
    { where: { id, user_id: input.userId } },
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

/** Sign out every other device while keeping the current session. */
export async function deleteOtherSessionsForUser(
  db: Database,
  userId: string,
  currentSessionId: string,
): Promise<number> {
  let result = await db.deleteMany(sessions, {
    where: and({ user_id: userId }, ne(sessions.id, currentSessionId)),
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

export function summarizeSession(
  row: SessionRow,
  currentSessionId: string,
): SessionSummary {
  return {
    id: row.id,
    device: summarizeUserAgent(row.user_agent),
    ip: row.ip,
    userAgent: row.user_agent,
    createdAt: row.created_at,
    lastSeenAt: row.last_seen_at,
    current: row.id === currentSessionId,
  };
}
