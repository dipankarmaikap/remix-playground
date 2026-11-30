import * as assert from "remix/assert";
import { describe, it } from "remix/test";

import { createTestDatabase } from "../../test/database.ts";
import { findOrganizationsForUser } from "./organizations.ts";
import { removeMember, updateMemberRole } from "./memberships.ts";
import { createUser } from "./users.ts";

describe("memberships", () => {
  it("refuses to demote or remove the last owner", async (t) => {
    let db = await createTestDatabase(t);
    let user = await createUser(db, {
      name: "Owner",
      email: "owner@example.com",
      password: "correct-horse-battery-staple",
    });
    assert.ok(user);

    let [organization] = await findOrganizationsForUser(db, user.id);
    assert.ok(organization);

    assert.equal(
      await updateMemberRole(db, {
        userId: user.id,
        organizationId: organization.id,
        role: "member",
      }),
      false,
    );
    assert.equal(
      await removeMember(db, {
        userId: user.id,
        organizationId: organization.id,
      }),
      false,
    );
  });
});
