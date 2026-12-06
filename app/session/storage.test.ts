import * as assert from "remix/assert";
import { createSession } from "remix/session";
import { describe, it } from "remix/test";

import { createTestDatabase } from "../../test/database.ts";
import { createUser } from "../data/users.ts";
import { sessions } from "../data/tables.ts";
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

  it("restores authenticated data and returns null when nothing changed", async (t) => {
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
    assert.equal(await store.save(restored), null);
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

  it("moves the row when the session id is regenerated", async (t) => {
    let database = await createTestDatabase(t);
    let store = storage(database);
    let user = await createAccount(database);

    let session = createSession();
    session.set("auth", { userId: user.id });
    let cookie = await store.save(session);
    assert.ok(cookie);
    let oldId = session.id;

    let restored = await store.read(cookie);
    restored.regenerateId(true);
    let rotated = await store.save(restored);
    assert.ok(rotated);
    assert.notEqual(rotated, cookie);

    assert.equal(
      await database.findOne(sessions, { where: { id: oldId } }),
      null,
    );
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
