import type { TestContext } from 'remix/test'

import { migrateDatabase, openDatabase } from '../app/db.ts'

/** A fresh migrated in-memory database, closed automatically after the test. */
export async function createTestDatabase(t: TestContext) {
  let database = openDatabase(':memory:')
  await migrateDatabase(database)
  t.after(() => database.close())
  return database
}
