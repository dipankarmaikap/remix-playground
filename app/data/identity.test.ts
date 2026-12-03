import * as assert from "remix/assert";
import { describe, it } from "remix/test";

import { createTestDatabase } from "../../test/database.ts";
import { resolveIdentity } from "./identity.ts";
import { findMembership } from "./memberships.ts";
import {
  ensurePersonalOrganization,
  findOrganizationsForUser,
} from "./organizations.ts";
import { memberships } from "./tables.ts";
import { createUser } from "./users.ts";

async function userWithoutMemberships(
  db: Awaited<ReturnType<typeof createTestDatabase>>,
) {
  let user = await createUser(db, {
    name: "Legacy",
    email: "legacy@example.com",
    password: "correct-horse-battery-staple",
  });
  assert.ok(user);
  let [organization] = await findOrganizationsForUser(db, user.id);
  assert.ok(organization);
  let membership = await findMembership(db, user.id, organization.id);
  assert.ok(membership);
  await db.delete(memberships, membership.id);
  return user;
}

describe("resolveIdentity", () => {
  it("does not create an organization during a read", async (t) => {
    let db = await createTestDatabase(t);
    let user = await userWithoutMemberships(db);

    assert.equal(await resolveIdentity(db, user.id), null);
    assert.equal((await findOrganizationsForUser(db, user.id)).length, 0);
  });

  it("resolves the organization created by the explicit repair path", async (t) => {
    let db = await createTestDatabase(t);
    let user = await userWithoutMemberships(db);

    await ensurePersonalOrganization(db, user);
    let identity = await resolveIdentity(db, user.id);

    assert.ok(identity);
    assert.equal(identity.role, "owner");
    assert.equal(identity.organizations.length, 1);
  });
});
