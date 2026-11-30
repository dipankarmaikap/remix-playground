import {
  belongsTo,
  column as c,
  hasMany,
  hasOne,
  table,
} from "remix/data-table";
import type { TableRow } from "remix/data-table";

// These definitions mirror db/migrations/*/up.sql. They describe stored rows
// for typed queries; the SQL migrations create the actual tables.
export const users = table({
  name: "users",
  columns: {
    id: c.text(),
    name: c.text().notNull(),
    email: c.text().notNull().unique(),
    created_at: c.text().notNull(),
  },
});

// Credentials live in their own table so a row loaded from `users` can never
// contain a password hash, and a DB principal could be limited to public rows.
export const passwordCredentials = table({
  name: "password_credentials",
  columns: {
    user_id: c.text(),
    password_hash: c.text().notNull(),
  },
  primaryKey: "user_id",
});

export const organizations = table({
  name: "organizations",
  columns: {
    id: c.text(),
    name: c.text().notNull(),
    slug: c.text().notNull().unique(),
    created_by: c.text().nullable(),
    created_at: c.text().notNull(),
  },
});

export const memberships = table({
  name: "memberships",
  columns: {
    id: c.text(),
    user_id: c.text().notNull(),
    organization_id: c.text().notNull(),
    role: c.text().notNull(),
    created_at: c.text().notNull(),
  },
});

// Only the hash is stored. The raw token appears in the invitation URL and is
// never written to the database, so a DB read cannot yield a usable link.
export const invitations = table({
  name: "invitations",
  columns: {
    id: c.text(),
    organization_id: c.text().notNull(),
    email: c.text().notNull(),
    role: c.text().notNull(),
    token_hash: c.text().notNull().unique(),
    invited_by: c.text().notNull(),
    expires_at: c.text().notNull(),
    accepted_at: c.text().nullable(),
    created_at: c.text().notNull(),
  },
});

export const userPassword = hasOne(users, passwordCredentials, {
  foreignKey: "user_id",
});

export const userMemberships = hasMany(users, memberships, {
  foreignKey: "user_id",
});

export const organizationMembers = hasMany(organizations, memberships, {
  foreignKey: "organization_id",
});

export const membershipOrganization = belongsTo(memberships, organizations, {
  foreignKey: "organization_id",
});

export type User = TableRow<typeof users>;
export type Organization = TableRow<typeof organizations>;
export type Membership = TableRow<typeof memberships>;
export type Invitation = TableRow<typeof invitations>;
