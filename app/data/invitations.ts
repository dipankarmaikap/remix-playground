import { createHash, randomBytes, randomUUID } from "node:crypto";
import type { Database } from "remix/data-table";
import { and, gt, isNull } from "remix/data-table";

import { addMember } from "./memberships.ts";
import type { InvitableRole } from "./rbac.ts";
import { invitations, memberships, type Invitation } from "./tables.ts";

export const INVITATION_TTL_DAYS = 7;

export type AcceptInvitationResult = "joined" | "already-member" | "invalid";

/** The raw token only ever appears in a URL; the database stores its digest. */
export function hashInvitationToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export async function createInvitation(
  db: Database,
  input: {
    organizationId: string;
    email: string;
    role: InvitableRole;
    invitedBy: string;
  },
): Promise<{ invitation: Invitation; token: string }> {
  let email = input.email.trim().toLowerCase();
  let token = randomBytes(32).toString("hex");
  let createdAt = new Date();
  let invitation: Invitation = {
    id: randomUUID(),
    organization_id: input.organizationId,
    email,
    role: input.role,
    token_hash: hashInvitationToken(token),
    invited_by: input.invitedBy,
    expires_at: new Date(
      createdAt.getTime() + INVITATION_TTL_DAYS * 24 * 60 * 60 * 1000,
    ).toISOString(),
    accepted_at: null,
    created_at: createdAt.toISOString(),
  };

  await db.transaction(async (tx) => {
    // Supersede an outstanding invitation so the unique pending index cannot
    // reject a re-invite, and so only the newest link stays usable.
    await tx.deleteMany(invitations, {
      where: and(
        { organization_id: input.organizationId, email },
        isNull(invitations.accepted_at),
      ),
    });
    await tx.create(invitations, invitation);
  });

  return { invitation, token };
}

export async function findPendingInvitationByToken(
  db: Database,
  token: string,
): Promise<Invitation | undefined> {
  let invitation = await db.findOne(invitations, {
    where: and(
      { token_hash: hashInvitationToken(token) },
      isNull(invitations.accepted_at),
      gt(invitations.expires_at, new Date().toISOString()),
    ),
  });
  return invitation ?? undefined;
}

export async function listPendingInvitations(
  db: Database,
  organizationId: string,
): Promise<Invitation[]> {
  return db.findMany(invitations, {
    where: and(
      { organization_id: organizationId },
      isNull(invitations.accepted_at),
      gt(invitations.expires_at, new Date().toISOString()),
    ),
    orderBy: ["created_at", "desc"],
  });
}

export async function acceptInvitation(
  db: Database,
  input: { invitation: Invitation; userId: string },
): Promise<AcceptInvitationResult> {
  let acceptedAt = new Date().toISOString();

  return db.transaction(async (tx) => {
    let claimed = await tx.updateMany(
      invitations,
      { accepted_at: acceptedAt },
      {
        where: and(
          { id: input.invitation.id },
          isNull(invitations.accepted_at),
          gt(invitations.expires_at, acceptedAt),
        ),
      },
    );
    if (claimed.affectedRows === 0) {
      let membership = await tx.findOne(memberships, {
        where: {
          user_id: input.userId,
          organization_id: input.invitation.organization_id,
        },
      });
      return membership ? "already-member" : "invalid";
    }

    let added = await addMember(tx, {
      userId: input.userId,
      organizationId: input.invitation.organization_id,
      role: input.invitation.role,
    });
    return added ? "joined" : "already-member";
  });
}

export async function cancelInvitation(
  db: Database,
  input: { organizationId: string; invitationId: string },
): Promise<boolean> {
  let result = await db.deleteMany(invitations, {
    where: and(
      { id: input.invitationId, organization_id: input.organizationId },
      isNull(invitations.accepted_at),
    ),
  });
  return result.affectedRows > 0;
}

export async function cancelPendingInvitationsForEmail(
  db: Database,
  input: { organizationId: string; email: string },
): Promise<void> {
  await db.deleteMany(invitations, {
    where: and(
      { organization_id: input.organizationId, email: input.email },
      isNull(invitations.accepted_at),
    ),
  });
}
