import type { Database } from "remix/data-table";

// SQLite exposes a single connection, so two overlapping db.transaction()
// calls fail with "cannot start a transaction within a transaction". Queue
// top-level transactions per database. Code inside a transaction receives the
// `tx` object and should keep using it directly rather than calling this
// helper again.
let tails = new WeakMap<Database, Promise<unknown>>();

export function transaction<T>(
  db: Database,
  callback: (tx: Database) => Promise<T>,
): Promise<T> {
  let tail = tails.get(db) ?? Promise.resolve();
  let run = tail.then(() => db.transaction(callback));
  tails.set(
    db,
    run.then(
      () => undefined,
      () => undefined,
    ),
  );
  return run;
}
