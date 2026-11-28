import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

import { loadMigrations, loadSeed } from 'remix/data-table/migrations/node'
import { createSqliteDatabase, type SqliteDatabase } from 'remix/data-table/sqlite'

// Paths are derived from this module so the database and migrations resolve the
// same way regardless of the process's working directory.
const migrationsDirectory = fileURLToPath(new URL('../db/migrations/', import.meta.url))
const seedFile = fileURLToPath(new URL('../db/seed.sql', import.meta.url))

export function defaultDatabasePath(): string {
  return (
    process.env.USERS_DB_PATH ??
    (process.env.NODE_ENV === 'test' ? ':memory:' : 'db/users.sqlite')
  )
}

export function openDatabase(filename = defaultDatabasePath()): SqliteDatabase {
  if (filename !== ':memory:') {
    mkdirSync(dirname(filename), { recursive: true })
  }

  return createSqliteDatabase({ filename, foreignKeys: true })
}

export async function migrateDatabase(db: SqliteDatabase): Promise<void> {
  await db.migrate(await loadMigrations(migrationsDirectory))
}

export async function seedDatabase(db: SqliteDatabase): Promise<void> {
  let seed = await loadSeed(seedFile)
  await seed(db)
}

/** The application-owned connection, opened at import and closed at shutdown. */
export const db = openDatabase()
