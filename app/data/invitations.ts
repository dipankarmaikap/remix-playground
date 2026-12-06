import { createHash, randomBytes, randomUUID } from "node:crypto";
import type { Database } from "remix/data-table";
import { and, gt, isNull } from "remix/data-table";

import { addMember } from "./memberships.ts";
import type { InvitableRole } from "./rbac.ts";
import { invitations, memberships, users, type Invitation } from "./tables.ts";
import { transaction } from "./transactions.ts";
import { normalizeEmail } from "./users.ts";

export const INVITATION_TTL_DAYS = 7;
export const DEFAULT_PENDING_INVITATIONS_LIMIT = 100;

export type PendingInvitation = Pick<
  Invitation,
  "id" | "email" | "role" | "expires_at" | "created_at"
>;

function isUniqueConstraintError(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  let { code, errcode } = error as { code?: unknown; errcode?: unknown };
  let message = error.message.toLowerCase();
  return (
    // node:sqlite reports ERR_SQLITE_ERROR plus an extended result code;
    // 2067 is SQLITE_CONSTRAINT_UNIQUE. The other codes cover drivers that
    // expose the constraint name directly (better-sqlite3/Postgres).
    errcode === 2067 ||
    code === "SQLITE_CONSTRAINT_UNIQUE" ||
    code === "SQLITE_CONSTRAINT" ||
    code === "23505" ||
    message.includes("unique constraint failed") ||
    message.includes("duplicate key")
  );
}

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
  let email = normalizeEmail(input.email);

  for (let attempt = 0; ; attempt++) {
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

    try {
      await transaction(db, async (tx) => {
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
    } catch (error) {
      // A concurrent invite can win the insert between our delete and create.
      // Retry once: the next attempt supersedes the row that raced us.
      if (attempt === 0 && isUniqueConstraintError(error)) continue;
      throw error;
    }
  }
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
  options: { limit?: number } = {},
): Promise<PendingInvitation[]> {
  let limit = options.limit ?? DEFAULT_PENDING_INVITATIONS_LIMIT;
  return db
    .query(invitations)
    .where(
      and(
        { organization_id: organizationId },
        isNull(invitations.accepted_at),
        gt(invitations.expires_at, new Date().toISOString()),
      ),
    )
    .select({
      id: invitations.id,
      email: invitations.email,
      role: invitations.role,
      expires_at: invitations.expires_at,
      created_at: invitations.created_at,
    })
    .orderBy(invitations.created_at, "desc")
    .limit(limit)
    .all();
}

export async function acceptInvitation(
  db: Database,
  input: { invitationId: string; userId: string },
): Promise<AcceptInvitationResult> {
  let acceptedAt = new Date().toISOString();

  return transaction(db, async (tx) => {
    // Reload the stored row inside the transaction. The caller only supplies
    // the id; organization, role, email and expiry are always authoritative
    // from the database so a stale or forged invitation object cannot grant a
    // different organization or a stronger role.
    let invitation = await tx.findOne(invitations, {
      where: { id: input.invitationId },
    });
    if (!invitation) return "invalid";

    let membership = await tx.findOne(memberships, {
      where: {
        user_id: input.userId,
        organization_id: invitation.organization_id,
      },
    });

    // An accept that already happened is idempotent for the bound member.
    if (invitation.accepted_at !== null) {
      return membership ? "already-member" : "invalid";
    }
    if (invitation.expires_at <= acceptedAt) return "invalid";

    let user = await tx.findOne(users, { where: { id: input.userId } });
    if (!user || normalizeEmail(user.email) !== invitation.email) {
      return "invalid";
    }

    // Compare-and-set keeps a concurrent accept from joining twice.
    let claimed = await tx.updateMany(
      invitations,
      { accepted_at: acceptedAt },
      {
        where: and(
          { id: invitation.id },
          isNull(invitations.accepted_at),
          gt(invitations.expires_at, acceptedAt),
        ),
      },
    );
    if (claimed.affectedRows === 0) return "invalid";

    let added = await addMember(tx, {
      userId: user.id,
      organizationId: invitation.organization_id,
      role: invitation.role,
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
