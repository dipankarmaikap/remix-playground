import {
  randomBytes,
  randomUUID,
  scrypt as scryptCallback,
  timingSafeEqual,
} from "node:crypto";
import { promisify } from "node:util";
import type { Database } from "remix/data-table";

import { insertPersonalOrganization } from "./organizations.ts";
import {
  passwordCredentials,
  userPassword,
  users,
  type User,
} from "./tables.ts";
import { transaction } from "./transactions.ts";

// Cast pins the 3-argument callback overload of the overloaded crypto.scrypt.
const scrypt = promisify(scryptCallback) as (
  password: string,
  salt: string,
  keylen: number,
) => Promise<Buffer>;

// A fixed, precomputed scrypt hash (salt '000...0' of 'unused-dummy-password').
// Verifying unknown emails against this keeps login timing comparable whether
// or not an account exists, without revealing account state.
const DUMMY_PASSWORD_HASH =
  "00000000000000000000000000000000:9a866a2a3782460000f15e0a792196c83e317d02bf77fffe1db3098e9661fd99a7f4697f33a5f6f9cd07109a77108b52e9626aa7d63dc695619d2b0b90d3f372";

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

async function hashPassword(password: string): Promise<string> {
  let salt = randomBytes(16).toString("hex");
  let hash = (await scrypt(password, salt, 64)).toString("hex");
  return `${salt}:${hash}`;
}

async function verifyPasswordHash(
  passwordHash: string,
  password: string,
): Promise<boolean> {
  let [salt, storedHash] = passwordHash.split(":");
  if (!salt || !storedHash) return false;

  let expected = Buffer.from(storedHash, "hex");
  if (expected.length !== 64) return false;

  let actual = await scrypt(password, salt, expected.length);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

export async function createUser(
  db: Database,
  input: { name: string; email: string; password: string },
): Promise<User | null> {
  let user: User = {
    id: randomUUID(),
    name: input.name,
    email: normalizeEmail(input.email),
    created_at: new Date().toISOString(),
  };
  let passwordHash = await hashPassword(input.password);

  // User, credentials, personal organization and owner membership move
  // together: a user without any organization has no tenancy context, and an
  // organization without an owner would be unmanageable. The upsert targets the
  // email unique index with an empty update, which the builder compiles to
  // `on conflict do nothing`: a duplicate email stays a normal result while the
  // unique constraint in the migration remains the final authority.
  let created = await transaction(db, async (tx) => {
    let inserted = await tx.query(users).upsert(user, {
      conflictTarget: ["email"],
      update: {},
    });
    if (inserted.affectedRows === 0) return false;

    await tx.create(passwordCredentials, {
      user_id: user.id,
      password_hash: passwordHash,
    });

    await insertPersonalOrganization(
      tx,
      { id: user.id, name: user.name },
      user.created_at,
    );
    return true;
  });

  return created ? user : null;
}

/**
 * Login data boundary: loads credentials through a relation and returns only
 * the public user. The stored hash never leaves this module.
 */
export async function verifyCredentials(
  db: Database,
  email: string,
  password: string,
): Promise<User | undefined> {
  let record = await db.findOne(users, {
    where: { email: normalizeEmail(email) },
    with: { password: userPassword },
  });
  let valid = await verifyPasswordHash(
    record?.password?.password_hash ?? DUMMY_PASSWORD_HASH,
    password,
  );

  if (!record || !valid) return undefined;

  let { password: _password, ...user } = record;
  return user;
}

export async function findUserById(
  db: Database,
  id: string,
): Promise<User | undefined> {
  return (await db.find(users, id)) ?? undefined;
}

export async function findUserByEmail(
  db: Database,
  email: string,
): Promise<User | undefined> {
  return (
    (await db.findOne(users, { where: { email: normalizeEmail(email) } })) ??
    undefined
  );
}

export async function updateUserName(
  db: Database,
  id: string,
  name: string,
): Promise<User> {
  // db.update throws when the target row is missing, so this never returns undefined.
  return db.update(users, id, { name });
}
