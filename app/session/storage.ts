import type { Database } from "remix/data-table";
import {
  createSession,
  type Session,
  type SessionStorage,
} from "remix/session";
import { createCookieSessionStorage } from "remix/session-storage/cookie";

import { sessions } from "../data/tables.ts";

/** Marks a cookie value that points at a server-side session row. */
export const SESSION_DB_PREFIX = "db:";

export const DEFAULT_SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7;

export interface HybridSessionStorageOptions {
  /** Sliding lifetime written to the row. Defaults to seven days. */
  ttlMs?: number;
  /** Injectable clock for tests. */
  now?: () => Date;
  /**
   * Request metadata captured when a session is written. The adapter stays
   * request-agnostic; the application supplies this from the router.
   */
  requestMeta?: () => { ip?: string | null; userAgent?: string | null };
}

type SessionDataTuple = [Record<string, unknown>, Record<string, unknown>];

/** The row a live session instance was read from (or last written to). */
interface PersistedRow {
  id: string;
  userId: string;
  createdAt: string;
}

/**
 * Anonymous sessions stay in the signed cookie, exactly like cookie storage.
 * Once a session contains an `auth` record it moves into the `sessions` table
 * and the cookie only carries `db:<id>`. That keeps CSRF-only visits out of the
 * database while making authenticated sessions revocable.
 */
export function createHybridSessionStorage(
  database: Database,
  options: HybridSessionStorageOptions = {},
): SessionStorage {
  let ttlMs = options.ttlMs ?? DEFAULT_SESSION_TTL_MS;
  let now = options.now ?? (() => new Date());
  let cookieStorage = createCookieSessionStorage();
  let persistedRows = new WeakMap<Session, PersistedRow>();

  return {
    async read(cookie) {
      if (!cookie) return createSession();

      if (!cookie.startsWith(SESSION_DB_PREFIX)) {
        return cookieStorage.read(cookie);
      }

      let id = cookie.slice(SESSION_DB_PREFIX.length);
      if (!id) return createSession();

      let row = await database.findOne(sessions, { where: { id } });
      let data = row ? parseSessionData(row.data) : undefined;
      if (row && data && row.expires_at > now().toISOString()) {
        let session = createSession(id, data);
        persistedRows.set(session, {
          id,
          userId: row.user_id,
          createdAt: row.created_at,
        });
        return session;
      }

      // A missing, malformed, or expired row means the session was revoked.
      if (row) await database.delete(sessions, id);
      return createSession();
    },

    async save(session) {
      let persisted = persistedRows.get(session);

      if (session.destroyed) {
        if (persisted) {
          await database.delete(sessions, persisted.id);
          persistedRows.delete(session);
        }
        return "";
      }

      let userId = readUserId(session);

      // Keep the original sign-in time only while the same account keeps its
      // session (for example invitation acceptance rotates the id). Signing in
      // as a different account starts a new sign-in record instead of
      // inheriting the previous user's timestamp.
      let createdAt =
        persisted && userId && persisted.userId === userId
          ? persisted.createdAt
          : undefined;

      // regenerateId(true) points at the id that must be removed. Deleting an
      // anonymous id here is a harmless no-op. A rotation without
      // deleteOldSession leaves the old row in place, so the new id becomes a
      // separate row that a client can still fall back to.
      if (session.deleteId) {
        await database.delete(sessions, session.deleteId);
        persistedRows.delete(session);
        persisted = undefined;
      } else if (persisted && persisted.id !== session.id) {
        persisted = undefined;
      }

      if (userId) {
        // A clean browser session still re-issues the cookie so its lifetime
        // slides with activity; only a dirty session needs a row write.
        if (persisted && !session.dirty) {
          return `${SESSION_DB_PREFIX}${session.id}`;
        }

        let current = now();
        let timestamp = current.toISOString();
        let expiresAt = new Date(current.getTime() + ttlMs).toISOString();
        let meta = options.requestMeta?.() ?? {};
        let values = {
          data: JSON.stringify(session.data),
          ip: meta.ip ?? null,
          user_agent: meta.userAgent ?? null,
          last_seen_at: timestamp,
          expires_at: expiresAt,
        };

        if (persisted) {
          // Update-only so an in-flight request cannot resurrect a session that
          // was revoked after this request read it.
          let result = await database.updateMany(sessions, values, {
            where: { id: session.id, user_id: userId },
          });
          if (result.affectedRows === 0) {
            persistedRows.delete(session);
            return "";
          }
        } else {
          await database.query(sessions).upsert(
            {
              id: session.id,
              user_id: userId,
              created_at: createdAt ?? timestamp,
              ...values,
            },
            {
              conflictTarget: ["id"],
              update: values,
            },
          );
        }

        persistedRows.set(session, {
          id: session.id,
          userId,
          createdAt: createdAt ?? timestamp,
        });
        return `${SESSION_DB_PREFIX}${session.id}`;
      }

      // The identity was invalidated (for example the user no longer exists),
      // so retire the row and keep the remaining state in the cookie.
      if (persisted) {
        await database.delete(sessions, persisted.id);
        persistedRows.delete(session);
      }
      return cookieStorage.save(session);
    },
  };
}

function readUserId(session: Session): string | undefined {
  let auth = session.get("auth");
  if (!auth || typeof auth !== "object") return undefined;
  let userId = (auth as { userId?: unknown }).userId;
  return typeof userId === "string" && userId.length > 0 ? userId : undefined;
}

function parseSessionData(data: string): SessionDataTuple | undefined {
  try {
    let parsed: unknown = JSON.parse(data);
    if (
      Array.isArray(parsed) &&
      parsed.length === 2 &&
      isRecord(parsed[0]) &&
      isRecord(parsed[1])
    ) {
      return parsed as SessionDataTuple;
    }
  } catch {
    // Fall through: a corrupt row is treated like a revoked session.
  }
  return undefined;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
