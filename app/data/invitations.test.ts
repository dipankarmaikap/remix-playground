import { randomUUID } from "node:crypto";
import * as assert from "remix/assert";
import { describe, it } from "remix/test";

import { createTestDatabase } from "../../test/database.ts";
import {
  acceptInvitation,
  cancelInvitation,
  createInvitation,
  findPendingInvitationByToken,
  hashInvitationToken,
  listPendingInvitations,
} from "./invitations.ts";
import { findMembership } from "./memberships.ts";
import { findOrganizationsForUser } from "./organizations.ts";
import { invitations } from "./tables.ts";
import { createUser } from "./users.ts";

async function ownerAndOrganization(
  db: Awaited<ReturnType<typeof createTestDatabase>>,
) {
  let owner = await createUser(db, {
    name: "Owner",
    email: "owner@example.com",
    password: "correct-horse-battery-staple",
  });
  assert.ok(owner);
  let organizations = await findOrganizationsForUser(db, owner.id);
  assert.equal(organizations.length, 1);
  return { owner, organizationId: organizations[0].id };
}

describe("invitations", () => {
  it("stores only a token hash and accepts an invitation once", async (t) => {
    let db = await createTestDatabase(t);
    let { owner, organizationId } = await ownerAndOrganization(db);
    let invitee = await createUser(db, {
      name: "Invitee",
      email: "invitee@example.com",
      password: "correct-horse-battery-staple",
    });
    assert.ok(invitee);

    let { invitation, token } = await createInvitation(db, {
      organizationId,
      email: invitee.email,
      role: "member",
      invitedBy: owner.id,
    });
    assert.notEqual(invitation.token_hash, token);
    assert.equal(invitation.token_hash, hashInvitationToken(token));
    assert.equal(
      (await findPendingInvitationByToken(db, token))?.id,
      invitation.id,
    );
    assert.equal((await listPendingInvitations(db, organizationId)).length, 1);

    assert.equal(
      await acceptInvitation(db, {
        invitationId: invitation.id,
        userId: invitee.id,
      }),
      "joined",
    );
    assert.equal(
      (await findMembership(db, invitee.id, organizationId))?.role,
      "member",
    );
    assert.equal(await findPendingInvitationByToken(db, token), undefined);
    assert.equal((await listPendingInvitations(db, organizationId)).length, 0);
  });

  it("supersedes an outstanding invitation and can cancel a pending one", async (t) => {
    let db = await createTestDatabase(t);
    let { owner, organizationId } = await ownerAndOrganization(db);

    let first = await createInvitation(db, {
      organizationId,
      email: "new@example.com",
      role: "admin",
      invitedBy: owner.id,
    });
    let second = await createInvitation(db, {
      organizationId,
      email: "new@example.com",
      role: "member",
      invitedBy: owner.id,
    });
    assert.equal(
      await findPendingInvitationByToken(db, first.token),
      undefined,
    );
    assert.ok(await findPendingInvitationByToken(db, second.token));

    assert.ok(
      await cancelInvitation(db, {
        organizationId,
        invitationId: second.invitation.id,
      }),
    );
    assert.equal(
      await findPendingInvitationByToken(db, second.token),
      undefined,
    );
  });

  it("serializes concurrent re-invites instead of overlapping transactions", async (t) => {
    let db = await createTestDatabase(t);
    let { owner, organizationId } = await ownerAndOrganization(db);

    let [first, second] = await Promise.all([
      createInvitation(db, {
        organizationId,
        email: "new@example.com",
        role: "admin",
        invitedBy: owner.id,
      }),
      createInvitation(db, {
        organizationId,
        email: "new@example.com",
        role: "member",
        invitedBy: owner.id,
      }),
    ]);

    assert.equal(
      await findPendingInvitationByToken(db, first.token),
      undefined,
    );
    assert.ok(await findPendingInvitationByToken(db, second.token));
    assert.equal((await listPendingInvitations(db, organizationId)).length, 1);
  });

  it("rejects expired tokens", async (t) => {
    let db = await createTestDatabase(t);
    let { owner, organizationId } = await ownerAndOrganization(db);
    let token = "expired-token";
    await db.create(invitations, {
      id: randomUUID(),
      organization_id: organizationId,
      email: "late@example.com",
      role: "member",
      token_hash: hashInvitationToken(token),
      invited_by: owner.id,
      expires_at: new Date(Date.now() - 1000).toISOString(),
      accepted_at: null,
      created_at: new Date(Date.now() - 60_000).toISOString(),
    });

    assert.equal(await findPendingInvitationByToken(db, token), undefined);
  });

  it("returns already-member for a second accept and clears pending state", async (t) => {
    let db = await createTestDatabase(t);
    let { owner, organizationId } = await ownerAndOrganization(db);
    let invitee = await createUser(db, {
      name: "Invitee",
      email: "invitee@example.com",
      password: "correct-horse-battery-staple",
    });
    assert.ok(invitee);

    let { invitation } = await createInvitation(db, {
      organizationId,
      email: invitee.email,
      role: "member",
      invitedBy: owner.id,
    });

    assert.equal(
      await acceptInvitation(db, {
        invitationId: invitation.id,
        userId: invitee.id,
      }),
      "joined",
    );
    assert.equal(
      await acceptInvitation(db, {
        invitationId: invitation.id,
        userId: invitee.id,
      }),
      "already-member",
    );
    assert.equal((await listPendingInvitations(db, organizationId)).length, 0);
  });

  it("excludes expired invitations from pending lists", async (t) => {
    let db = await createTestDatabase(t);
    let { owner, organizationId } = await ownerAndOrganization(db);

    await db.create(invitations, {
      id: randomUUID(),
      organization_id: organizationId,
      email: "stale@example.com",
      role: "member",
      token_hash: hashInvitationToken("stale-token"),
      invited_by: owner.id,
      expires_at: new Date(Date.now() - 1000).toISOString(),
      accepted_at: null,
      created_at: new Date(Date.now() - 60_000).toISOString(),
    });

    assert.equal((await listPendingInvitations(db, organizationId)).length, 0);
  });

  it("enforces the stored email binding instead of trusting the caller", async (t) => {
    let db = await createTestDatabase(t);
    let { owner, organizationId } = await ownerAndOrganization(db);
    let invitee = await createUser(db, {
      name: "Invitee",
      email: "invitee@example.com",
      password: "correct-horse-battery-staple",
    });
    let other = await createUser(db, {
      name: "Other",
      email: "other@example.com",
      password: "correct-horse-battery-staple",
    });
    assert.ok(invitee && other);

    let { invitation, token } = await createInvitation(db, {
      organizationId,
      email: invitee.email,
      role: "admin",
      invitedBy: owner.id,
    });

    // Only the id is passed, so the stored email/role are authoritative.
    assert.equal(
      await acceptInvitation(db, {
        invitationId: invitation.id,
        userId: other.id,
      }),
      "invalid",
    );
    assert.equal(await findMembership(db, other.id, organizationId), undefined);
    assert.ok(
      await findPendingInvitationByToken(db, token),
      "a rejected accept must not consume the invitation",
    );
  });

  it("rejects acceptance once the stored invitation has expired", async (t) => {
    let db = await createTestDatabase(t);
    let { owner, organizationId } = await ownerAndOrganization(db);
    let invitee = await createUser(db, {
      name: "Invitee",
      email: "invitee@example.com",
      password: "correct-horse-battery-staple",
    });
    assert.ok(invitee);

    let invitationId = randomUUID();
    await db.create(invitations, {
      id: invitationId,
      organization_id: organizationId,
      email: invitee.email,
      role: "member",
      token_hash: hashInvitationToken("expired-accept"),
      invited_by: owner.id,
      expires_at: new Date(Date.now() - 1000).toISOString(),
      accepted_at: null,
      created_at: new Date(Date.now() - 60_000).toISOString(),
    });

    assert.equal(
      await acceptInvitation(db, { invitationId, userId: invitee.id }),
      "invalid",
    );
    assert.equal(
      await findMembership(db, invitee.id, organizationId),
      undefined,
    );
  });

  it("never reuses an accepted invitation for another account", async (t) => {
    let db = await createTestDatabase(t);
    let { owner, organizationId } = await ownerAndOrganization(db);
    let invitee = await createUser(db, {
      name: "Invitee",
      email: "invitee@example.com",
      password: "correct-horse-battery-staple",
    });
    let other = await createUser(db, {
      name: "Other",
      email: "other@example.com",
      password: "correct-horse-battery-staple",
    });
    assert.ok(invitee && other);

    let { invitation } = await createInvitation(db, {
      organizationId,
      email: invitee.email,
      role: "admin",
      invitedBy: owner.id,
    });
    assert.equal(
      await acceptInvitation(db, {
        invitationId: invitation.id,
        userId: invitee.id,
      }),
      "joined",
    );

    assert.equal(
      await acceptInvitation(db, {
        invitationId: invitation.id,
        userId: other.id,
      }),
      "invalid",
    );
    assert.equal(await findMembership(db, other.id, organizationId), undefined);
    assert.equal(
      (await findMembership(db, invitee.id, organizationId))?.role,
      "admin",
      "the stored invitation role is applied, not a caller-supplied one",
    );
  });

  it("normalizes invitation email on direct table writes", async (t) => {
    let db = await createTestDatabase(t);
    let { owner, organizationId } = await ownerAndOrganization(db);
    let id = randomUUID();

    await db.create(invitations, {
      id,
      organization_id: organizationId,
      email: "  MiXeD@Example.COM  ",
      role: "member",
      token_hash: hashInvitationToken("mixed-case"),
      invited_by: owner.id,
      expires_at: new Date(Date.now() + 60_000).toISOString(),
      accepted_at: null,
      created_at: new Date().toISOString(),
    });

    assert.equal((await db.find(invitations, id))?.email, "mixed@example.com");
  });
});
