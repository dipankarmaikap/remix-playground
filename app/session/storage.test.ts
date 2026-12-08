import * as assert from "remix/assert";
import { createSession } from "remix/session";
import { describe, it } from "remix/test";

import { createTestDatabase } from "../../test/database.ts";
import { touchSession } from "../data/sessions.ts";
import { sessions } from "../data/tables.ts";
import { createUser } from "../data/users.ts";
import { createHybridSessionStorage, SESSION_DB_PREFIX } from "./storage.ts";

const now = new Date("2026-01-01T00:00:00.000Z");

function storage(
  database: Awaited<ReturnType<typeof createTestDatabase>>,
  options: { now?: () => Date; ttlMs?: number } = {},
) {
  return createHybridSessionStorage(database, {
    now: options.now ?? (() => now),
    ttlMs: options.ttlMs ?? 60_000,
    requestMeta: () => ({
      ip: "203.0.113.5",
      userAgent: "Mozilla/5.0 (Windows NT 10.0) Chrome/120.0",
    }),
  });
}

async function createAccount(
  database: Awaited<ReturnType<typeof createTestDatabase>>,
) {
  let user = await createUser(database, {
    name: "Ada Lovelace",
    email: "ada@example.com",
    password: "correct-horse-battery-staple",
  });
  assert.ok(user);
  return user;
}

describe("hybrid session storage", () => {
  it("keeps anonymous sessions in the cookie and out of the database", async (t) => {
    let database = await createTestDatabase(t);
    let store = storage(database);

    let session = createSession();
    session.set("_csrf", "anonymous-token");

    let cookie = await store.save(session);
    assert.ok(cookie);
    assert.ok(!cookie.startsWith(SESSION_DB_PREFIX));
    assert.equal((await database.query(sessions).all()).length, 0);

    let restored = await store.read(cookie);
    assert.equal(restored.get("_csrf"), "anonymous-token");
    assert.equal((await database.query(sessions).all()).length, 0);
  });

  it("moves an authenticated session into the database with request metadata", async (t) => {
    let database = await createTestDatabase(t);
    let store = storage(database);
    let user = await createAccount(database);

    let session = createSession();
    session.set("auth", { userId: user.id, organizationId: "org-1" });

    let cookie = await store.save(session);
    assert.equal(cookie, `${SESSION_DB_PREFIX}${session.id}`);

    let row = await database.findOne(sessions, { where: { id: session.id } });
    assert.ok(row);
    assert.equal(row.user_id, user.id);
    assert.equal(row.ip, "203.0.113.5");
    assert.match(row.user_agent ?? "", /Chrome/);
    assert.equal(row.created_at, now.toISOString());
    assert.equal(
      row.expires_at,
      new Date(now.getTime() + 60_000).toISOString(),
    );
  });

  it("re-issues the cookie for a clean session without writing the row", async (t) => {
    let database = await createTestDatabase(t);
    let store = storage(database);
    let user = await createAccount(database);

    let session = createSession();
    session.set("auth", { userId: user.id, organizationId: "org-1" });
    let cookie = await store.save(session);
    assert.ok(cookie);

    let restored = await store.read(cookie);
    assert.equal(restored.id, session.id);
    assert.deepEqual(restored.get("auth"), {
      userId: user.id,
      organizationId: "org-1",
    });

    // The value is returned so the browser-side max-age slides with activity,
    // but a clean session does not need a database write.
    assert.equal(await store.save(restored), cookie);
    assert.equal((await database.query(sessions).all()).length, 1);
  });

  it("touches last activity and slides the expiry on an existing row", async (t) => {
    let database = await createTestDatabase(t);
    let user = await createAccount(database);

    let store = storage(database);
    let session = createSession();
    session.set("auth", { userId: user.id });
    let cookie = await store.save(session);
    assert.ok(cookie);

    let later = new Date(now.getTime() + 30_000);
    await touchSession(database, session.id, {
      userId: user.id,
      ip: "198.51.100.9",
      userAgent: "Mozilla/5.0 (X11; Linux x86_64) Firefox/120.0",
      ttlMs: 60_000,
      now: later,
    });

    let row = await database.findOne(sessions, { where: { id: session.id } });
    assert.ok(row);
    assert.equal(row.last_seen_at, later.toISOString());
    assert.equal(row.ip, "198.51.100.9");
    assert.match(row.user_agent ?? "", /Firefox/);
    assert.equal(
      row.expires_at,
      new Date(later.getTime() + 60_000).toISOString(),
    );
  });

  it("deletes the row when the session is destroyed", async (t) => {
    let database = await createTestDatabase(t);
    let store = storage(database);
    let user = await createAccount(database);

    let session = createSession();
    session.set("auth", { userId: user.id });
    let cookie = await store.save(session);
    assert.ok(cookie);

    let restored = await store.read(cookie);
    restored.destroy();

    assert.equal(await store.save(restored), "");
    assert.equal(
      await database.findOne(sessions, { where: { id: session.id } }),
      null,
    );
  });

  it("moves the row when the session id is regenerated and keeps the sign-in time", async (t) => {
    let database = await createTestDatabase(t);
    let store = storage(database);
    let user = await createAccount(database);

    let session = createSession();
    session.set("auth", { userId: user.id });
    let cookie = await store.save(session);
    assert.ok(cookie);
    let oldId = session.id;

    let later = new Date(now.getTime() + 30_000);
    let rotatedStore = storage(database, { now: () => later });
    let restored = await rotatedStore.read(cookie);
    let createdAt = (await database.findOne(sessions, { where: { id: oldId } }))
      ?.created_at;
    restored.regenerateId(true);
    let rotated = await rotatedStore.save(restored);
    assert.ok(rotated);
    assert.notEqual(rotated, cookie);

    assert.equal(
      await database.findOne(sessions, { where: { id: oldId } }),
      null,
    );
    let row = await database.findOne(sessions, { where: { id: restored.id } });
    assert.ok(row);
    // "Signed in" must not jump to now just because the id rotated.
    assert.equal(row.created_at, createdAt);
    assert.equal(row.last_seen_at, later.toISOString());
  });

  it("starts a new sign-in record when another account signs in", async (t) => {
    let database = await createTestDatabase(t);
    let store = storage(database);
    let ada = await createAccount(database);
    let grace = await createUser(database, {
      name: "Grace Hopper",
      email: "grace@example.com",
      password: "correct-horse-battery-staple",
    });
    assert.ok(grace);

    let session = createSession();
    session.set("auth", { userId: ada.id });
    let cookie = await store.save(session);
    assert.ok(cookie);

    // A browser that is already signed in signs in again as another account.
    // completeAuth rotates the id and deletes the old row; the replacement row
    // must not inherit Ada's "signed in" timestamp.
    let later = new Date(now.getTime() + 30_000);
    let rotatedStore = storage(database, { now: () => later });
    let restored = await rotatedStore.read(cookie);
    restored.regenerateId(true);
    restored.set("auth", { userId: grace.id });
    assert.ok(await rotatedStore.save(restored));

    assert.equal(
      await database.findOne(sessions, { where: { id: session.id } }),
      null,
    );
    let row = await database.findOne(sessions, { where: { id: restored.id } });
    assert.ok(row);
    assert.equal(row.user_id, grace.id);
    assert.equal(row.created_at, later.toISOString());
  });

  it("keeps the old row when the id rotates without deleteOldSession", async (t) => {
    let database = await createTestDatabase(t);
    let store = storage(database);
    let user = await createAccount(database);

    let session = createSession();
    session.set("auth", { userId: user.id });
    let cookie = await store.save(session);
    assert.ok(cookie);

    let restored = await store.read(cookie);
    let oldId = restored.id;
    // The default `regenerateId()` leaves the old row alone. The store must
    // insert the new row instead of failing the update and clearing the cookie.
    restored.regenerateId();
    let rotated = await store.save(restored);
    assert.equal(rotated, `${SESSION_DB_PREFIX}${restored.id}`);

    assert.ok(await database.findOne(sessions, { where: { id: oldId } }));
    assert.ok(await database.findOne(sessions, { where: { id: restored.id } }));
  });

  it("treats an expired row as revoked", async (t) => {
    let database = await createTestDatabase(t);
    let user = await createAccount(database);

    let atStart = storage(database);
    let session = createSession();
    session.set("auth", { userId: user.id });
    let cookie = await atStart.save(session);
    assert.ok(cookie);

    let later = storage(database, {
      now: () => new Date(now.getTime() + 120_000),
    });
    let restored = await later.read(cookie);
    assert.notEqual(restored.id, session.id);
    assert.equal(
      await database.findOne(sessions, { where: { id: session.id } }),
      null,
    );
  });

  it("treats a deleted row as revoked", async (t) => {
    let database = await createTestDatabase(t);
    let store = storage(database);
    let user = await createAccount(database);

    let session = createSession();
    session.set("auth", { userId: user.id });
    let cookie = await store.save(session);
    assert.ok(cookie);

    await database.delete(sessions, session.id);
    let restored = await store.read(cookie);
    assert.notEqual(restored.id, session.id);
    assert.equal(restored.get("auth"), undefined);
  });

  it("does not resurrect a session revoked after it was read", async (t) => {
    let database = await createTestDatabase(t);
    let store = storage(database);
    let user = await createAccount(database);

    let session = createSession();
    session.set("auth", { userId: user.id });
    let cookie = await store.save(session);
    assert.ok(cookie);

    let restored = await store.read(cookie);
    restored.set("_csrf", "changed");
    await database.delete(sessions, session.id);

    assert.equal(await store.save(restored), "");
    assert.equal(
      await database.findOne(sessions, { where: { id: session.id } }),
      null,
    );
  });

  it("retires the row when the identity is invalidated", async (t) => {
    let database = await createTestDatabase(t);
    let store = storage(database);
    let user = await createAccount(database);

    let session = createSession();
    session.set("auth", { userId: user.id });
    let cookie = await store.save(session);
    assert.ok(cookie);

    let restored = await store.read(cookie);
    restored.unset("auth");
    let anonymousCookie = await store.save(restored);

    assert.ok(anonymousCookie);
    assert.ok(!anonymousCookie.startsWith(SESSION_DB_PREFIX));
    assert.equal(
      await database.findOne(sessions, { where: { id: session.id } }),
      null,
    );
  });
});
