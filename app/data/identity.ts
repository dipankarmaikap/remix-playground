import type { Database } from "remix/data-table";

import {
  ensurePersonalOrganization,
  findOrganizationsForUser,
  type UserOrganization,
} from "./organizations.ts";
import type { Role } from "./rbac.ts";
import type { Organization, User } from "./tables.ts";
import { findUserById } from "./users.ts";

/**
 * Everything an authenticated request needs for authorization: the user plus
 * the active organization and that user's role in it. Kept out of the session
 * cookie, so a role change or membership removal takes effect immediately.
 */
export interface AuthIdentity extends User {
  organization: Organization;
  role: Role;
  organizations: UserOrganization[];
}

export async function resolveIdentity(
  db: Database,
  userId: string,
  activeOrganizationId?: string | null,
): Promise<AuthIdentity | null> {
  let user = await findUserById(db, userId);
  if (!user) return null;

  let organizations = await findOrganizationsForUser(db, userId);
  if (organizations.length === 0) {
    await ensurePersonalOrganization(db, user);
    organizations = await findOrganizationsForUser(db, userId);
  }
  if (organizations.length === 0) return null;

  let active =
    organizations.find(
      (organization) => organization.id === activeOrganizationId,
    ) ?? organizations[0];
  let { role: _role, ...organization } = active;

  return {
    ...user,
    organization,
    role: active.role,
    organizations,
  };
}
