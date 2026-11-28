import type { Database } from "remix/data-table";
import { createContextKey, type Middleware } from "remix/router";

import { db } from "../db.ts";

export const databaseContext = createContextKey<Database>(db);

/**
 * Puts the application-owned database on each request's context so actions and
 * auth middleware read `context.db` instead of importing a global connection.
 * Tests pass their own migrated in-memory database to get an isolated boundary.
 */
export function loadDatabase(database: Database = db): Middleware<{
  key: typeof databaseContext;
  value: Database;
  property: "db";
}> {
  return (context, next) => {
    context.set(databaseContext, database, { property: "db" });
    return next();
  };
}
