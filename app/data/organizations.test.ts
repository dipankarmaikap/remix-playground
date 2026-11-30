import * as assert from "remix/assert";
import { sql } from "remix/data-table";
import { describe, it } from "remix/test";

import { createTestDatabase } from "../../test/database.ts";
import { resolveIdentity } from "./identity.ts";
import {
  createOrganizationWithOwner,
  deleteOrganization,
  findOrganizationById,
  findOrganizationsForUser,
  updateOrganizationName,
} from "./organizations.ts";
import { createUser } from "./users.ts";

describe("organizations and identity", () => {
  it("gives every new user a personal organization and owner membership", async (t) => {
    let db = await createTestDatabase(t);
    let user = await createUser(db, {
      name: "Ada Lovelace",
      email: "ada@example.com",
      password: "correct-horse-battery-staple",
    });
    assert.ok(user);

    let organizations = await findOrganizationsForUser(db, user.id);
    assert.equal(organizations.length, 1);
    assert.equal(organizations[0].name, "Ada Lovelace's workspace");
    assert.equal(organizations[0].role, "owner");
    assert.match(organizations[0].slug, /^ada-lovelace-s-workspace-/);
  });

  it("resolves the active organization with a fallback to the first membership", async (t) => {
    let db = await createTestDatabase(t);
    let user = await createUser(db, {
      name: "Grace Hopper",
      email: "grace@example.com",
      password: "correct-horse-battery-staple",
    });
    assert.ok(user);
    let first = (await findOrganizationsForUser(db, user.id))[0];
    let second = await createOrganizationWithOwner(db, {
      name: "Compiler Lab",
      ownerId: user.id,
    });

    let active = await resolveIdentity(db, user.id, second.id);
    assert.ok(active);
    assert.equal(active.organization.id, second.id);
    assert.equal(active.role, "owner");
    assert.equal(active.organizations.length, 2);

    // A stale or revoked organization id must never leave a request without
    // a valid tenancy context.
    let fallback = await resolveIdentity(db, user.id, "not-a-membership");
    assert.ok(fallback);
    assert.equal(fallback.organization.id, first.id);
    assert.equal(await resolveIdentity(db, "not-a-user"), null);
  });

  it("renames and deletes organizations", async (t) => {
    let db = await createTestDatabase(t);
    let user = await createUser(db, {
      name: "Alan Turing",
      email: "alan@example.com",
      password: "correct-horse-battery-staple",
    });
    assert.ok(user);
    let organization = await createOrganizationWithOwner(db, {
      name: "Bletchley Park",
      ownerId: user.id,
    });

    let renamed = await updateOrganizationName(
      db,
      organization.id,
      "Bletchley",
    );
    assert.equal(renamed.name, "Bletchley");
    assert.ok(await deleteOrganization(db, organization.id));
    assert.equal(
      await findOrganizationsForUser(db, user.id).then((rows) =>
        rows.some((row) => row.id === organization.id),
      ),
      false,
    );
  });

  it("keeps organizations when the creator user is deleted", async (t) => {
    let db = await createTestDatabase(t);
    let user = await createUser(db, {
      name: "Creator",
      email: "creator@example.com",
      password: "correct-horse-battery-staple",
    });
    assert.ok(user);
    let organization = await createOrganizationWithOwner(db, {
      name: "Shared Org",
      ownerId: user.id,
    });

    await db.exec(sql`delete from users where id = ${user.id}`);

    let remaining = await findOrganizationById(db, organization.id);
    assert.ok(remaining);
    assert.equal(remaining.created_by, null);
  });
});
