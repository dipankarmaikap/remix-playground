import * as assert from "remix/assert";
import { describe, it } from "remix/test";

import {
  canManageRole,
  hasPermission,
  isInvitableRole,
  isRole,
  permissions,
} from "./rbac.ts";

describe("organization RBAC", () => {
  it("grants the full permission set to owners only", () => {
    for (let permission of permissions) {
      assert.ok(hasPermission("owner", permission));
    }
    assert.ok(hasPermission("admin", "members:invite"));
    assert.ok(hasPermission("admin", "organization:update"));
    assert.ok(!hasPermission("admin", "organization:delete"));
    assert.ok(!hasPermission("member", "members:invite"));
    assert.ok(hasPermission("member", "members:read"));
    assert.ok(!hasPermission("unknown", "members:read"));
  });

  it("lets owners manage any role but restricts admins and members", () => {
    assert.ok(canManageRole("owner", "owner"));
    assert.ok(canManageRole("owner", "admin"));
    assert.ok(canManageRole("admin", "admin"));
    assert.ok(canManageRole("admin", "member"));
    assert.ok(!canManageRole("admin", "owner"));
    assert.ok(!canManageRole("member", "member"));
    assert.ok(!canManageRole("admin", "intruder"));
  });

  it("never allows inviting an owner", () => {
    assert.ok(isRole("member"));
    assert.ok(!isRole("guest"));
    assert.ok(isInvitableRole("admin"));
    assert.ok(!isInvitableRole("owner"));
  });
});
