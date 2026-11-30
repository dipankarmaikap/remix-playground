import { randomUUID } from "node:crypto";
import type { Database } from "remix/data-table";
import { sql } from "remix/data-table";

import type { Role } from "./rbac.ts";
import { memberships, organizations, type Organization } from "./tables.ts";

/** An organization as seen by one of its members. */
export interface UserOrganization extends Organization {
  role: Role;
}

export async function insertPersonalOrganization(
  tx: Database,
  user: { id: string; name: string },
  createdAt = new Date().toISOString(),
): Promise<Organization> {
  let organization: Organization = {
    id: randomUUID(),
    name: `${user.name}'s workspace`,
    created_by: user.id,
    created_at: createdAt,
  };

  await tx.create(organizations, organization);
  await tx.create(memberships, {
    id: randomUUID(),
    user_id: user.id,
    organization_id: organization.id,
    role: "owner",
    created_at: createdAt,
  });

  return organization;
}

export async function ensurePersonalOrganization(
  db: Database,
  user: { id: string; name: string },
): Promise<void> {
  await db.transaction(async (tx) => {
    let result = await tx.exec(sql`
      select 1 from memberships where user_id = ${user.id} limit 1
    `);
    if ((result.rows ?? []).length > 0) return;
    await insertPersonalOrganization(tx, user);
  });
}

export async function createOrganizationWithOwner(
  db: Database,
  input: { name: string; ownerId: string },
): Promise<Organization> {
  let createdAt = new Date().toISOString();
  let organization: Organization = {
    id: randomUUID(),
    name: input.name,
    created_by: input.ownerId,
    created_at: createdAt,
  };

  await db.transaction(async (tx) => {
    await tx.create(organizations, organization);
    await tx.create(memberships, {
      id: randomUUID(),
      user_id: input.ownerId,
      organization_id: organization.id,
      role: "owner",
      created_at: createdAt,
    });
  });

  return organization;
}

export async function findOrganizationsForUser(
  db: Database,
  userId: string,
): Promise<UserOrganization[]> {
  let result = await db.exec(sql`
    select o.id, o.name, o.created_by, o.created_at, m.role
    from memberships as m
    inner join organizations as o on o.id = m.organization_id
    where m.user_id = ${userId}
    order by m.created_at asc
  `);
  return (result.rows ?? []) as unknown as UserOrganization[];
}

export async function findOrganizationById(
  db: Database,
  id: string,
): Promise<Organization | undefined> {
  return (await db.find(organizations, id)) ?? undefined;
}

export async function updateOrganizationName(
  db: Database,
  id: string,
  name: string,
): Promise<Organization> {
  return db.update(organizations, id, { name });
}

export async function deleteOrganization(
  db: Database,
  id: string,
): Promise<boolean> {
  return db.delete(organizations, id);
}
