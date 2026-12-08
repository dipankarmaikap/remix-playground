import { column as c, hasOne, table } from "remix/data-table";
import type { TableRow } from "remix/data-table";

import { invitableRoles, roles } from "./rbac.ts";

// `beforeWrite` normalizes emails for every `remix/data-table` write, not just
// the app helpers that remember to call `normalizeEmail`. Raw SQL (seed files,
// the atomic membership updates) bypasses hooks, so the case-insensitive unique
// indexes in migration 0003 remain the final authority. Predicates are not
// normalized by hooks; the finder helpers still normalize their arguments.
function normalizeEmailWrite<Row extends { email: string }>(
  value: Partial<Row>,
): Partial<Row> {
  if (typeof value.email !== "string") return value;
  return { ...value, email: value.email.trim().toLowerCase() };
}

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
  beforeWrite({ value }) {
    return { value: normalizeEmailWrite(value) };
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
    role: c.enum(roles).notNull(),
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
    role: c.enum(invitableRoles).notNull(),
    token_hash: c.text().notNull().unique(),
    invited_by: c.text().notNull(),
    expires_at: c.text().notNull(),
    accepted_at: c.text().nullable(),
    created_at: c.text().notNull(),
  },
  beforeWrite({ value }) {
    return { value: normalizeEmailWrite(value) };
  },
});

export const clients = table({
  name: "clients",
  columns: {
    id: c.text(),
    organization_id: c.text().notNull(),
    name: c.text().notNull(),
    email: c.text().notNull(),
    created_at: c.text().notNull(),
  },
});

// Server-side copy of an authenticated session. Anonymous sessions stay in the
// signed cookie and never reach this table.
export const sessions = table({
  name: "sessions",
  columns: {
    id: c.text(),
    user_id: c.text().notNull(),
    data: c.text().notNull(),
    ip: c.text().nullable(),
    user_agent: c.text().nullable(),
    created_at: c.text().notNull(),
    last_seen_at: c.text().notNull(),
    expires_at: c.text().notNull(),
  },
});

export const userPassword = hasOne(users, passwordCredentials, {
  foreignKey: "user_id",
});

export type User = TableRow<typeof users>;
export type Organization = TableRow<typeof organizations>;
export type Membership = TableRow<typeof memberships>;
export type Invitation = TableRow<typeof invitations>;
export type Client = TableRow<typeof clients>;
export type SessionRow = TableRow<typeof sessions>;
