import type { TestContext } from "remix/test";

import { migrateDatabase, openDatabase } from "../app/db.ts";

export async function createTestDatabase(t: TestContext) {
  let database = openDatabase(":memory:");
  await migrateDatabase(database);
  t.after(() => database.close());
  return database;
}
