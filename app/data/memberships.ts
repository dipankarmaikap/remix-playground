import { randomUUID } from "node:crypto";
import type { Database } from "remix/data-table";
import { eq, sql } from "remix/data-table";

import type { Role } from "./rbac.ts";
import { memberships, users, type Membership } from "./tables.ts";

export const DEFAULT_MEMBERS_LIMIT = 200;

export interface MemberRow {
  id: string;
  name: string;
  email: string;
  role: string;
  joined_at: string;
}

export async function findMembership(
  db: Database,
  userId: string,
  organizationId: string,
): Promise<Membership | undefined> {
  return (
    (await db.findOne(memberships, {
      where: { user_id: userId, organization_id: organizationId },
    })) ?? undefined
  );
}

export async function listMembers(
  db: Database,
  organizationId: string,
  options: { limit?: number } = {},
): Promise<MemberRow[]> {
  let limit = options.limit ?? DEFAULT_MEMBERS_LIMIT;
  return db
    .query(memberships)
    .join(users, eq(memberships.user_id, users.id))
    .where({ organization_id: organizationId })
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      role: memberships.role,
      joined_at: memberships.created_at,
    })
    .orderBy(memberships.created_at, "asc")
    .limit(limit)
    .all();
}

export async function addMember(
  db: Database,
  input: { userId: string; organizationId: string; role: Role },
): Promise<boolean> {
  // An empty update with a conflict target compiles to `on conflict do nothing`,
  // so an existing membership is reported as false instead of raising.
  let result = await db.query(memberships).upsert(
    {
      id: randomUUID(),
      user_id: input.userId,
      organization_id: input.organizationId,
      role: input.role,
      created_at: new Date().toISOString(),
    },
    {
      conflictTarget: ["user_id", "organization_id"],
      update: {},
    },
  );
  return result.affectedRows > 0;
}

// The last-owner guard has to compare the target row against an aggregate in
// the same statement. The query builder has no subquery predicates, and table
// hooks (`validate`/`beforeWrite`/`beforeDelete`) are synchronous and only see
// the incoming values/predicates, not other rows. Keep this as one conditional
// statement so a concurrent demotion cannot leave an organization ownerless.
//
// The same statement also enforces `canManageRole` (owners manage everyone;
// admins may not touch owners or grant owner) so a caller outside the members
// controller cannot bypass the role matrix.
export async function updateMemberRole(
  db: Database,
  input: {
    userId: string;
    organizationId: string;
    role: Role;
    actorRole: Role;
  },
): Promise<boolean> {
  let result = await db.exec(sql`
    update memberships
    set role = ${input.role}
    where user_id = ${input.userId} and organization_id = ${input.organizationId}
      and (
        ${input.actorRole} = 'owner'
        or (
          ${input.actorRole} = 'admin'
          and role <> 'owner'
          and ${input.role} <> 'owner'
        )
      )
      and (
        role <> 'owner'
        or ${input.role} = 'owner'
        or (
          select count(*) from memberships
          where organization_id = ${input.organizationId} and role = 'owner'
        ) > 1
      )
  `);
  return (result.affectedRows ?? 0) > 0;
}

// Same atomic last-owner and `canManageRole` guards as updateMemberRole; see
// the note there.
export async function removeMember(
  db: Database,
  input: { userId: string; organizationId: string; actorRole: Role },
): Promise<boolean> {
  let result = await db.exec(sql`
    delete from memberships
    where user_id = ${input.userId} and organization_id = ${input.organizationId}
      and (
        ${input.actorRole} = 'owner'
        or (${input.actorRole} = 'admin' and role <> 'owner')
      )
      and (
        role <> 'owner'
        or (
          select count(*) from memberships
          where organization_id = ${input.organizationId} and role = 'owner'
        ) > 1
      )
  `);
  return (result.affectedRows ?? 0) > 0;
}

export async function countOwners(
  db: Database,
  organizationId: string,
): Promise<number> {
  return db.count(memberships, {
    where: { organization_id: organizationId, role: "owner" },
  });
}
