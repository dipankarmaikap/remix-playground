import * as assert from "remix/assert";
import type { Database } from "remix/data-table";
import { describe, it } from "remix/test";

import { createTestDatabase } from "../../test/database.ts";
import {
  addMember,
  findMembership,
  removeMember,
  updateMemberRole,
} from "./memberships.ts";
import { findOrganizationsForUser } from "./organizations.ts";
import { createUser } from "./users.ts";

async function ownerAndOrganization(db: Database) {
  let user = await createUser(db, {
    name: "Owner",
    email: "owner@example.com",
    password: "correct-horse-battery-staple",
  });
  assert.ok(user);
  let [organization] = await findOrganizationsForUser(db, user.id);
  assert.ok(organization);
  return { owner: user, organizationId: organization.id };
}

async function memberOf(
  db: Database,
  organizationId: string,
  email: string,
  role: "owner" | "admin" | "member",
) {
  let user = await createUser(db, {
    name: email,
    email,
    password: "correct-horse-battery-staple",
  });
  assert.ok(user);
  assert.ok(await addMember(db, { userId: user.id, organizationId, role }));
  return user;
}

describe("memberships", () => {
  it("refuses to demote or remove the last owner", async (t) => {
    let db = await createTestDatabase(t);
    let { owner, organizationId } = await ownerAndOrganization(db);

    assert.equal(
      await updateMemberRole(db, {
        userId: owner.id,
        organizationId,
        role: "member",
        actorRole: "owner",
      }),
      false,
    );
    assert.equal(
      await removeMember(db, {
        userId: owner.id,
        organizationId,
        actorRole: "owner",
      }),
      false,
    );
  });

  it("enforces canManageRole in the data layer", async (t) => {
    let db = await createTestDatabase(t);
    let { owner, organizationId } = await ownerAndOrganization(db);
    let admin = await memberOf(
      db,
      organizationId,
      "admin@example.com",
      "admin",
    );
    let member = await memberOf(
      db,
      organizationId,
      "member@example.com",
      "member",
    );

    // An admin may manage a member but not an owner, and may not grant owner.
    assert.equal(
      await updateMemberRole(db, {
        userId: member.id,
        organizationId,
        role: "admin",
        actorRole: "admin",
      }),
      true,
    );
    assert.equal(
      await updateMemberRole(db, {
        userId: owner.id,
        organizationId,
        role: "admin",
        actorRole: "admin",
      }),
      false,
    );
    assert.equal(
      await updateMemberRole(db, {
        userId: admin.id,
        organizationId,
        role: "owner",
        actorRole: "admin",
      }),
      false,
    );
    assert.equal(
      await removeMember(db, {
        userId: owner.id,
        organizationId,
        actorRole: "admin",
      }),
      false,
    );

    // A plain member cannot manage anyone.
    assert.equal(
      await updateMemberRole(db, {
        userId: admin.id,
        organizationId,
        role: "member",
        actorRole: "member",
      }),
      false,
    );
    assert.equal(
      await removeMember(db, {
        userId: admin.id,
        organizationId,
        actorRole: "member",
      }),
      false,
    );

    assert.equal(
      (await findMembership(db, owner.id, organizationId))?.role,
      "owner",
    );
    assert.equal(
      (await findMembership(db, admin.id, organizationId))?.role,
      "admin",
    );
    assert.equal(
      (await findMembership(db, member.id, organizationId))?.role,
      "admin",
    );

    // Owners can still remove an admin.
    assert.equal(
      await removeMember(db, {
        userId: admin.id,
        organizationId,
        actorRole: "owner",
      }),
      true,
    );
  });
});
