import { column as c, hasOne, table } from 'remix/data-table'
import type { TableRow } from 'remix/data-table'

// These definitions mirror db/migrations/0001_create_users/up.sql. They describe
// stored rows for typed queries; the SQL migration creates the actual tables.
export const users = table({
  name: 'users',
  columns: {
    id: c.text().primaryKey(),
    name: c.text().notNull(),
    email: c.text().notNull().unique('users_email_uq'),
    created_at: c.text().notNull(),
  },
})

// Credentials live in their own table so a row loaded from `users` can never
// contain a password hash, and a DB principal could be limited to public rows.
export const passwordCredentials = table({
  name: 'password_credentials',
  columns: {
    user_id: c.text().primaryKey(),
    password_hash: c.text().notNull(),
  },
  primaryKey: 'user_id',
})

export const userPassword = hasOne(users, passwordCredentials, { foreignKey: 'user_id' })

export type User = TableRow<typeof users>
