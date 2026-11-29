import { createHash, randomBytes, randomUUID } from "node:crypto";
import type { Database } from "remix/data-table";
import { sql, type SqlStatement } from "remix/data-table";

import { addMember } from "./memberships.ts";
import type { InvitableRole, Role } from "./rbac.ts";
import { invitations, type Invitation } from "./tables.ts";

export const INVITATION_TTL_DAYS = 7;

/** The raw token only ever appears in a URL; the database stores its digest. */
export function hashInvitationToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

async function pendingInvitations(
  db: Database,
  statement: SqlStatement,
): Promise<Invitation[]> {
  let result = await db.exec(statement);
  return (result.rows ?? []) as unknown as Invitation[];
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
  let token = randomBytes(32).toString("hex");
  let createdAt = new Date();
  let invitation: Invitation = {
    id: randomUUID(),
    organization_id: input.organizationId,
    email: input.email,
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
    await tx.exec(sql`
      delete from invitations
      where organization_id = ${input.organizationId}
        and email = ${input.email}
        and accepted_at is null
    `);
    await tx.create(invitations, invitation);
  });

  return { invitation, token };
}

export async function findPendingInvitationByToken(
  db: Database,
  token: string,
): Promise<Invitation | undefined> {
  let matches = await pendingInvitations(
    db,
    sql`
      select id, organization_id, email, role, token_hash, invited_by,
             expires_at, accepted_at, created_at
      from invitations
      where token_hash = ${hashInvitationToken(token)} and accepted_at is null
    `,
  );
  let invitation = matches[0];
  if (!invitation || Date.parse(invitation.expires_at) <= Date.now()) {
    return undefined;
  }
  return invitation;
}

export async function listPendingInvitations(
  db: Database,
  organizationId: string,
): Promise<Invitation[]> {
  return pendingInvitations(
    db,
    sql`
      select id, organization_id, email, role, token_hash, invited_by,
             expires_at, accepted_at, created_at
      from invitations
      where organization_id = ${organizationId} and accepted_at is null
      order by created_at desc
    `,
  );
}

export async function acceptInvitation(
  db: Database,
  input: { invitation: Invitation; userId: string },
): Promise<boolean> {
  let acceptedAt = new Date().toISOString();

  return db.transaction(async (tx) => {
    let added = await addMember(tx, {
      userId: input.userId,
      organizationId: input.invitation.organization_id,
      role: input.invitation.role as Role,
    });
    if (!added) return false;

    let result = await tx.exec(sql`
      update invitations
      set accepted_at = ${acceptedAt}
      where id = ${input.invitation.id} and accepted_at is null
    `);
    return (result.affectedRows ?? 0) > 0;
  });
}

export async function cancelInvitation(
  db: Database,
  input: { organizationId: string; invitationId: string },
): Promise<boolean> {
  let result = await db.exec(sql`
    delete from invitations
    where id = ${input.invitationId}
      and organization_id = ${input.organizationId}
      and accepted_at is null
  `);
  return (result.affectedRows ?? 0) > 0;
}
