import * as assert from "remix/assert";
import { sql } from "remix/data-table";
import { describe, it } from "remix/test";

import {
  assertSeedAllowed,
  migrateDatabase,
  openDatabase,
  seedDatabase,
} from "./db.ts";
import { organizations, passwordCredentials, users } from "./data/tables.ts";

const seedUserId = "00000000-0000-4000-8000-000000000001";
const seedOrganizationId = "00000000-0000-4000-8000-000000000010";

describe("database migrations and seed", () => {
  it("creates separate user and credential tables and loads the seed", async (t) => {
    let db = openDatabase(":memory:");
    t.after(() => db.close());

    await migrateDatabase(db);
    await seedDatabase(db);

    let user = await db.find(users, seedUserId);
    assert.ok(user);
    assert.equal(user.email, "ada@example.com");
    assert.equal(user.name, "Ada Lovelace");
    assert.ok(!("password_hash" in user));

    let credential = await db.find(passwordCredentials, seedUserId);
    assert.ok(credential);
    assert.match(credential.password_hash, /^[0-9a-f]{32}:[0-9a-f]{128}$/);

    // The seed is idempotent; repeating it must not create a duplicate user.
    await seedDatabase(db);
    assert.equal(
      (await db.findMany(users, { where: { email: user.email } })).length,
      1,
    );
    assert.equal(
      (
        await db.findMany(passwordCredentials, {
          where: { user_id: seedUserId },
        })
      ).length,
      1,
    );
  });

  it("enforces case-insensitive email uniqueness in SQLite", async (t) => {
    let db = openDatabase(":memory:");
    t.after(() => db.close());
    await migrateDatabase(db);

    // Raw SQL bypasses the table hook, so this proves the database index.
    await db.exec(sql`
      insert into users (id, name, email, created_at)
      values ('case-1', 'Ada', 'Ada@Example.com', '2026-01-01T00:00:00.000Z')
    `);
    await assert.rejects(
      db.exec(sql`
        insert into users (id, name, email, created_at)
        values ('case-2', 'Ada', 'ada@example.com', '2026-01-01T00:00:00.000Z')
      `),
      (error: unknown) =>
        String((error as { cause?: unknown }).cause).includes(
          "UNIQUE constraint failed",
        ),
    );
  });

  it("seeds cleanly when the demo email exists under another id", async (t) => {
    let db = openDatabase(":memory:");
    t.after(() => db.close());
    await migrateDatabase(db);

    await db.create(users, {
      id: "real-user-id",
      name: "Ada",
      email: "ada@example.com",
      created_at: "2026-01-01T00:00:00.000Z",
    });

    await seedDatabase(db);

    assert.equal(await db.find(users, seedUserId), null);
    assert.ok(await db.find(passwordCredentials, "real-user-id"));
    assert.ok(await db.find(organizations, seedOrganizationId));
    assert.ok(
      (
        await db.findMany(users, {
          where: { email: "ada@example.com" },
        })
      ).length === 1,
    );
  });

  it("refuses to seed in production", () => {
    assert.throws(
      () => assertSeedAllowed({ NODE_ENV: "production" }),
      /Refusing to seed in production/,
    );
    assert.doesNotThrow(() => assertSeedAllowed({ NODE_ENV: "development" }));
    assert.doesNotThrow(() => assertSeedAllowed({ NODE_ENV: "test" }));
    assert.doesNotThrow(() => assertSeedAllowed({}));
  });
});
