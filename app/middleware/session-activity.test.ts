import * as assert from "remix/assert";
import { Auth } from "remix/middleware/auth";
import type { NextFunction, RequestContext } from "remix/router";
import { createSession, Session } from "remix/session";
import { describe, it } from "remix/test";

import { createTestDatabase } from "../../test/database.ts";
import { sessions } from "../data/tables.ts";
import { createUser } from "../data/users.ts";
import { createHybridSessionStorage } from "../session/storage.ts";
import { trackSessionActivity } from "./session-activity.ts";

const ttlMs = 60_000;
const start = new Date("2026-01-01T00:00:00.000Z");

type Database = Awaited<ReturnType<typeof createTestDatabase>>;
type SessionInstance = ReturnType<typeof createSession>;

function store(database: Database, at: Date, lifetime = ttlMs) {
  return createHybridSessionStorage(database, {
    now: () => at,
    ttlMs: lifetime,
  });
}

async function account(database: Database) {
  let user = await createUser(database, {
    name: "Ada Lovelace",
    email: "ada@example.com",
    password: "correct-horse-battery-staple",
  });
  assert.ok(user);
  return user;
}

async function liveSession(database: Database, userId: string) {
  let session = createSession();
  session.set("auth", { userId });
  assert.ok(await store(database, start).save(session));

  let restored = await store(database, start).read(`db:${session.id}`);
  assert.equal(restored.id, session.id);
  return restored;
}

/**
 * The middleware only reads the auth and session keys; a live RequestContext
 * would need a full router and database middleware to provide them.
 */
function contextFor(session: SessionInstance, userId?: string) {
  let values = new Map<unknown, unknown>([
    [Session, session],
    [Auth, userId ? { ok: true, identity: { id: userId } } : undefined],
  ]);
  return {
    get(key: unknown) {
      return values.get(key);
    },
  } as unknown as RequestContext;
}

const next: NextFunction = async () => new Response("ok");

describe("trackSessionActivity", () => {
  it("touches a clean session and slides its expiry", async (t) => {
    let database = await createTestDatabase(t);
    let user = await account(database);
    let session = await liveSession(database, user.id);

    let clock = new Date(start.getTime() + 30_000);
    let activity = trackSessionActivity(database, {
      ttlMs,
      touchIntervalMs: 0,
      sweepIntervalMs: ttlMs,
      now: () => clock,
    });

    let response = await activity(contextFor(session, user.id), next);
    assert.equal(response.status, 200);

    let row = await database.findOne(sessions, { where: { id: session.id } });
    assert.ok(row);
    assert.equal(row.last_seen_at, clock.toISOString());
    assert.equal(
      row.expires_at,
      new Date(clock.getTime() + ttlMs).toISOString(),
    );
  });

  it("skips the extra update when the session store will write anyway", async (t) => {
    let database = await createTestDatabase(t);
    let user = await account(database);
    let session = await liveSession(database, user.id);
    session.set("notice", "Written by the store");
    assert.ok(session.dirty);

    let clock = new Date(start.getTime() + 30_000);
    let activity = trackSessionActivity(database, {
      ttlMs,
      sweepIntervalMs: ttlMs,
      now: () => clock,
    });
    await activity(contextFor(session, user.id), next);

    let row = await database.findOne(sessions, { where: { id: session.id } });
    assert.ok(row);
    assert.equal(row.last_seen_at, start.toISOString());
  });

  it("leaves anonymous requests and their expired rows alone", async (t) => {
    let database = await createTestDatabase(t);
    let user = await account(database);
    let expired = createSession();
    expired.set("auth", { userId: user.id });
    assert.ok(
      await store(database, new Date(start.getTime() - 10 * 60_000)).save(
        expired,
      ),
    );
    let anonymous = createSession();

    let clock = new Date(start.getTime() + 30_000);
    let activity = trackSessionActivity(database, {
      ttlMs,
      sweepIntervalMs: 0,
      now: () => clock,
    });
    await activity(contextFor(anonymous), next);

    // No signed-in identity, so no touch and no sweep.
    assert.equal((await database.query(sessions).all()).length, 1);
  });

  it("prunes expired rows on the next authenticated request", async (t) => {
    let database = await createTestDatabase(t);
    let user = await account(database);
    let old = createSession();
    old.set("auth", { userId: user.id });
    assert.ok(
      await store(database, new Date(start.getTime() - 10 * 60_000)).save(old),
    );
    let session = await liveSession(database, user.id);

    let activity = trackSessionActivity(database, {
      ttlMs,
      sweepIntervalMs: 0,
      now: () => start,
    });
    await activity(contextFor(session, user.id), next);

    assert.deepEqual(
      (await database.query(sessions).all()).map((row) => row.id),
      [session.id],
    );
  });

  it("throttles activity writes for a busy session", async (t) => {
    let database = await createTestDatabase(t);
    let user = await account(database);
    let session = await liveSession(database, user.id);

    let clock = new Date(start.getTime() + 30_000);
    let activity = trackSessionActivity(database, {
      ttlMs,
      touchIntervalMs: 60_000,
      sweepIntervalMs: ttlMs,
      now: () => clock,
    });

    // The row was touched at `start`, so a request 30s later is inside the
    // interval and must not take another write.
    await activity(contextFor(session, user.id), next);
    let row = await database.findOne(sessions, { where: { id: session.id } });
    assert.ok(row);
    assert.equal(row.last_seen_at, start.toISOString());

    // Just past the interval, the next request refreshes the row again.
    clock = new Date(start.getTime() + 61_000);
    await activity(contextFor(session, user.id), next);
    row = await database.findOne(sessions, { where: { id: session.id } });
    assert.ok(row);
    assert.equal(row.last_seen_at, clock.toISOString());
  });

  it("keeps the response when activity tracking fails", async (t) => {
    let database = await createTestDatabase(t);
    let user = await account(database);
    let session = await liveSession(database, user.id);
    let errorMock = t.mock.method(console, "error", () => {});

    let failingDatabase = {
      updateMany: async () => {
        throw new Error("database unavailable");
      },
    } as unknown as Database;
    let activity = trackSessionActivity(failingDatabase, {
      ttlMs,
      touchIntervalMs: 0,
      now: () => new Date(start.getTime() + 30_000),
    });

    let response = await activity(contextFor(session, user.id), next);

    // The page was already rendered; a bookkeeping failure must not replace it
    // with a 500. The next request retries the refresh.
    assert.equal(response.status, 200);
    assert.equal(errorMock.mock.calls.length, 1);
  });
});
