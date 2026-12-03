import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";

import { loadMigrations, loadSeed } from "remix/data-table/migrations/node";
import {
  createSqliteDatabase,
  type SqliteDatabase,
} from "remix/data-table/sqlite";

// Paths are derived from this module so the database and migrations resolve the
// same way regardless of the process's working directory.
const migrationsDirectory = fileURLToPath(
  new URL("../db/migrations/", import.meta.url),
);
const seedFile = fileURLToPath(new URL("../db/seed.sql", import.meta.url));

export function defaultDatabasePath(): string {
  return (
    process.env.USERS_DB_PATH ??
    (process.env.NODE_ENV === "test" ? ":memory:" : "db/users.sqlite")
  );
}

export function openDatabase(filename = defaultDatabasePath()): SqliteDatabase {
  if (filename !== ":memory:") {
    mkdirSync(dirname(filename), { recursive: true });
  }

  return createSqliteDatabase({ filename, foreignKeys: true });
}

export async function migrateDatabase(db: SqliteDatabase): Promise<void> {
  await db.migrate(await loadMigrations(migrationsDirectory));
}

/**
 * The seed inserts an account with a published password, so it must never run
 * against production data. Kept as a function so the guard is testable and can
 * sit in front of every caller, not just the npm script.
 */
export function assertSeedAllowed(env: NodeJS.ProcessEnv = process.env): void {
  if (env.NODE_ENV === "production") {
    throw new Error(
      "Refusing to seed in production: db/seed.sql creates a demo account with a known password. " +
        "Run the seed only in development or test.",
    );
  }
}

export async function seedDatabase(db: SqliteDatabase): Promise<void> {
  assertSeedAllowed();
  let seed = await loadSeed(seedFile);
  await seed(db);
}

export const db = openDatabase();
