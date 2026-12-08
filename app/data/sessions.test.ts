import * as assert from "remix/assert";
import { createSession } from "remix/session";
import { describe, it } from "remix/test";

import { createTestDatabase } from "../../test/database.ts";
import { createHybridSessionStorage } from "../session/storage.ts";
import {
  deleteExpiredSessions,
  deleteOtherSessionsForUser,
  listSessionsForUser,
  touchSession,
} from "./sessions.ts";
import { sessions } from "./tables.ts";
import { createUser } from "./users.ts";

const hour = 60 * 60 * 1000;
const now = Date.now();

type Database = Awaited<ReturnType<typeof createTestDatabase>>;

function storeAt(database: Database, at: Date, ttlMs = hour) {
  return createHybridSessionStorage(database, { now: () => at, ttlMs });
}

async function createRow(
  database: Database,
  userId: string,
  at: Date,
  ttlMs = hour,
) {
  let session = createSession();
  session.set("auth", { userId, organizationId: "org-1" });
  assert.ok(await storeAt(database, at, ttlMs).save(session));
  return session.id;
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

describe("session queries", () => {
  it("lists only unexpired sessions, newest activity first", async (t) => {
    let database = await createTestDatabase(t);
    let user = await account(database);

    let older = await createRow(database, user.id, new Date(now - 120_000));
    let newer = await createRow(database, user.id, new Date(now - 60_000));
    // Written ten minutes ago with a one-minute lifetime: expired long ago.
    await createRow(database, user.id, new Date(now - 10 * 60_000), 60_000);

    let listed = await listSessionsForUser(database, user.id);
    assert.deepEqual(
      listed.map((row) => row.id),
      [newer, older],
    );
  });

  it("can throttle activity writes per session", async (t) => {
    let database = await createTestDatabase(t);
    let user = await account(database);
    let at = new Date(now);
    let id = await createRow(database, user.id, at);

    assert.equal(
      await touchSession(database, id, {
        userId: user.id,
        ip: "203.0.113.5",
        userAgent: "Mozilla/5.0",
        ttlMs: hour,
        minIntervalMs: 60_000,
        now: new Date(at.getTime() + 30_000),
      }),
      false,
    );
    let row = await database.findOne(sessions, { where: { id } });
    assert.ok(row);
    assert.equal(row.last_seen_at, at.toISOString());

    let later = new Date(at.getTime() + 61_000);
    assert.equal(
      await touchSession(database, id, {
        userId: user.id,
        ip: "203.0.113.5",
        userAgent: "Mozilla/5.0",
        ttlMs: hour,
        minIntervalMs: 60_000,
        now: later,
      }),
      true,
    );
    row = await database.findOne(sessions, { where: { id } });
    assert.ok(row);
    assert.equal(row.last_seen_at, later.toISOString());
  });

  it("signs out only the other live sessions", async (t) => {
    let database = await createTestDatabase(t);
    let user = await account(database);

    let current = await createRow(database, user.id, new Date(now + 60_000));
    let other = await createRow(database, user.id, new Date(now + 60_000));
    // Already expired, so it is invisible on the Security page and the sweep
    // owns its removal.
    let expired = await createRow(
      database,
      user.id,
      new Date(now - 10 * 60_000),
      60_000,
    );

    assert.equal(
      await deleteOtherSessionsForUser(database, user.id, current),
      1,
    );

    let remaining = (await database.query(sessions).all())
      .map((row) => row.id)
      .sort();
    assert.deepEqual(remaining, [current, expired].sort());
    assert.ok(!remaining.includes(other));
  });

  it("deletes only expired rows", async (t) => {
    let database = await createTestDatabase(t);
    let user = await account(database);

    await createRow(database, user.id, new Date(now - 10 * 60_000), 60_000);
    let live = await createRow(database, user.id, new Date(now));

    assert.equal(await deleteExpiredSessions(database), 1);
    assert.deepEqual(
      (await database.query(sessions).all()).map((row) => row.id),
      [live],
    );
    assert.equal(await deleteExpiredSessions(database), 0);
  });
});
