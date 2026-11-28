import * as assert from "remix/assert";
import { describe, it } from "remix/test";

import { migrateDatabase, openDatabase, seedDatabase } from "./db.ts";
import { passwordCredentials, users } from "./data/tables.ts";

const seedUserId = "00000000-0000-4000-8000-000000000001";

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
});
