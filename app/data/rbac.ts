/**
 * Fixed organization roles and the permissions they grant. Authorization is
 * checked against this matrix at the point of every mutating action; the data
 * layer separately enforces who may manage which role.
 */
export const roles = ["owner", "admin", "member"] as const;
export type Role = (typeof roles)[number];

/** Owners are assigned, never invited. */
export const invitableRoles = ["admin", "member"] as const;
export type InvitableRole = (typeof invitableRoles)[number];

export const permissions = [
  "organization:read",
  "organization:update",
  "organization:delete",
  "members:read",
  "members:invite",
  "members:update",
  "members:remove",
] as const;
export type Permission = (typeof permissions)[number];

const rolePermissions: Record<Role, ReadonlySet<Permission>> = {
  owner: new Set(permissions),
  admin: new Set<Permission>([
    "organization:read",
    "organization:update",
    "members:read",
    "members:invite",
    "members:update",
    "members:remove",
  ]),
  member: new Set<Permission>(["organization:read", "members:read"]),
};

export function isRole(value: string): value is Role {
  return (roles as readonly string[]).includes(value);
}

export function isInvitableRole(value: string): value is InvitableRole {
  return (invitableRoles as readonly string[]).includes(value);
}

export function hasPermission(value: string, permission: Permission): boolean {
  return isRole(value) && rolePermissions[value].has(permission);
}

/** Owners can manage everyone; admins can manage admins and members. */
export function canManageRole(actorRole: string, targetRole: string): boolean {
  if (!isRole(actorRole) || !isRole(targetRole)) return false;
  if (actorRole === "owner") return true;
  return actorRole === "admin" && targetRole !== "owner";
}

export function roleLabel(role: string): string {
  return isRole(role) ? role.charAt(0).toUpperCase() + role.slice(1) : role;
}
