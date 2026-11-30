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
      await acceptInvitation(db, { invitation, userId: invitee.id }),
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
      await acceptInvitation(db, { invitation, userId: invitee.id }),
      "joined",
    );
    assert.equal(
      await acceptInvitation(db, { invitation, userId: invitee.id }),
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
});
