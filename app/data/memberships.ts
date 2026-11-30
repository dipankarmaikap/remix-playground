import { randomUUID } from "node:crypto";
import type { Database } from "remix/data-table";
import { sql } from "remix/data-table";

import type { Role } from "./rbac.ts";
import { memberships, type Membership } from "./tables.ts";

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
): Promise<MemberRow[]> {
  let result = await db.exec(sql`
    select u.id, u.name, u.email, m.role, m.created_at as joined_at
    from memberships as m
    inner join users as u on u.id = m.user_id
    where m.organization_id = ${organizationId}
    order by m.created_at asc
  `);
  return (result.rows ?? []) as unknown as MemberRow[];
}

export async function addMember(
  db: Database,
  input: { userId: string; organizationId: string; role: Role },
): Promise<boolean> {
  let result = await db.exec(sql`
    insert or ignore into memberships (id, user_id, organization_id, role, created_at)
    values (${randomUUID()}, ${input.userId}, ${input.organizationId}, ${input.role}, ${new Date().toISOString()})
  `);
  return (result.affectedRows ?? 0) > 0;
}

export async function updateMemberRole(
  db: Database,
  input: { userId: string; organizationId: string; role: Role },
): Promise<boolean> {
  let result = await db.exec(sql`
    update memberships
    set role = ${input.role}
    where user_id = ${input.userId} and organization_id = ${input.organizationId}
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

export async function removeMember(
  db: Database,
  input: { userId: string; organizationId: string },
): Promise<boolean> {
  let result = await db.exec(sql`
    delete from memberships
    where user_id = ${input.userId} and organization_id = ${input.organizationId}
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
  let result = await db.exec(sql`
    select count(*) as total
    from memberships
    where organization_id = ${organizationId} and role = 'owner'
  `);
  return Number(
    (result.rows?.[0] as { total?: number } | undefined)?.total ?? 0,
  );
}
