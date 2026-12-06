import { randomUUID } from "node:crypto";
import type { Database } from "remix/data-table";
import { eq } from "remix/data-table";

import type { Role } from "./rbac.ts";
import { memberships, organizations, type Organization } from "./tables.ts";
import { transaction } from "./transactions.ts";

export const DEFAULT_USER_ORGANIZATIONS_LIMIT = 100;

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
  await transaction(db, async (tx) => {
    let membership = await tx.findOne(memberships, {
      where: { user_id: user.id },
    });
    if (membership) return;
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

  await transaction(db, async (tx) => {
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
  options: { limit?: number } = {},
): Promise<UserOrganization[]> {
  let limit = options.limit ?? DEFAULT_USER_ORGANIZATIONS_LIMIT;
  return db
    .query(memberships)
    .join(organizations, eq(memberships.organization_id, organizations.id))
    .where({ user_id: userId })
    .select({
      id: organizations.id,
      name: organizations.name,
      created_by: organizations.created_by,
      created_at: organizations.created_at,
      role: memberships.role,
    })
    .orderBy(memberships.created_at, "asc")
    .limit(limit)
    .all();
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
