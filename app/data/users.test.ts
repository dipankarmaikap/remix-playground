import * as assert from "remix/assert";
import { describe, it } from "remix/test";

import { createTestDatabase } from "../../test/database.ts";
import { users } from "./tables.ts";
import { createUser, findUserById, verifyCredentials } from "./users.ts";

describe("user store", () => {
  it("creates a user and verifies credentials without exposing the hash", async (t) => {
    let db = await createTestDatabase(t);

    let user = await createUser(db, {
      name: "Ada Lovelace",
      email: "  ADA@Example.COM  ",
      password: "correct-horse-battery-staple",
    });

    assert.ok(user);
    assert.equal(user.name, "Ada Lovelace");
    assert.equal(user.email, "ada@example.com");
    assert.ok(user.id);
    assert.ok(user.created_at);
    assert.deepEqual(Object.keys(user).sort(), [
      "created_at",
      "email",
      "id",
      "name",
    ]);
    assert.ok(!("passwordHash" in user));

    let verified = await verifyCredentials(
      db,
      "ada@example.com",
      "correct-horse-battery-staple",
    );
    assert.ok(verified);
    assert.deepEqual(verified, user);
    assert.ok(!("passwordHash" in verified));
  });

  it("rejects bad credentials and duplicate emails, and returns only public fields", async (t) => {
    let db = await createTestDatabase(t);

    let user = await createUser(db, {
      name: "Grace Hopper",
      email: "grace@example.com",
      password: "a-very-good-password",
    });
    assert.ok(user);

    assert.equal(
      await verifyCredentials(db, "grace@example.com", "wrong-password"),
      undefined,
    );
    assert.equal(
      await verifyCredentials(db, "nobody@example.com", "a-very-good-password"),
      undefined,
    );
    assert.equal(
      await createUser(db, {
        name: "Someone Else",
        email: " GRACE@example.com ",
        password: "another-good-password",
      }),
      null,
    );

    let byId = await findUserById(db, user.id);
    assert.ok(byId);
    // SQLite returns a null-prototype row, so compare fields rather than prototypes.
    assert.equal(byId.id, user.id);
    assert.equal(byId.name, user.name);
    assert.equal(byId.email, user.email);
    assert.equal(byId.created_at, user.created_at);
    assert.deepEqual(Object.keys(byId).sort(), [
      "created_at",
      "email",
      "id",
      "name",
    ]);
    assert.ok(!("passwordHash" in byId));
    assert.equal(await findUserById(db, "not-a-user-id"), undefined);
  });

  it("normalizes email on direct table writes through beforeWrite", async (t) => {
    let db = await createTestDatabase(t);

    await db.create(users, {
      id: "hook-user",
      name: "Hook",
      email: "  MiXeD@Example.COM  ",
      created_at: new Date().toISOString(),
    });
    assert.equal(
      (await findUserById(db, "hook-user"))?.email,
      "mixed@example.com",
    );

    await db.update(users, "hook-user", {
      email: " UPDATED@Example.COM ",
    });
    assert.equal(
      (await findUserById(db, "hook-user"))?.email,
      "updated@example.com",
    );
  });
});
