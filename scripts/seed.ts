import { openDatabase, seedDatabase } from "../app/db.ts";

// `npm run db:seed` runs this wrapper instead of `remix db seed` so the
// production guard in seedDatabase() cannot be bypassed by the documented
// command. Use `remix db seed` only when you intentionally need the raw CLI.
// Match remix.json's file default rather than the app's NODE_ENV=test
// `:memory:` default, which would seed a database that is discarded on exit.
let filename = process.env.USERS_DB_PATH?.trim() || "db/users.sqlite";
let db = openDatabase(filename);
try {
  await seedDatabase(db);
  console.log("Seeded development data.");
} finally {
  db.close();
}
