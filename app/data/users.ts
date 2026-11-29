import {
  randomBytes,
  randomUUID,
  scrypt as scryptCallback,
  timingSafeEqual,
} from "node:crypto";
import { promisify } from "node:util";
import type { Database } from "remix/data-table";
import { sql } from "remix/data-table";

import { slugify } from "./organizations.ts";
import {
  memberships,
  organizations,
  passwordCredentials,
  userPassword,
  users,
  type User,
} from "./tables.ts";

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

function normalizeEmail(email: string): string {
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
  // organization without an owner would be unmanageable. ON CONFLICT DO NOTHING
  // keeps duplicate emails a normal result while the unique constraint in the
  // migration remains the final authority.
  let created = await db.transaction(async (tx) => {
    let inserted = await tx.exec(sql`
      insert into users (id, name, email, created_at)
      values (${user.id}, ${user.name}, ${user.email}, ${user.created_at})
      on conflict(email) do nothing
    `);
    if (inserted.affectedRows === 0) return false;

    await tx.create(passwordCredentials, {
      user_id: user.id,
      password_hash: passwordHash,
    });

    let workspaceName = `${user.name}'s workspace`;
    let organizationId = randomUUID();
    await tx.create(organizations, {
      id: organizationId,
      name: workspaceName,
      slug: `${slugify(workspaceName)}-${randomBytes(4).toString("hex")}`,
      created_by: user.id,
      created_at: user.created_at,
    });
    await tx.create(memberships, {
      id: randomUUID(),
      user_id: user.id,
      organization_id: organizationId,
      role: "owner",
      created_at: user.created_at,
    });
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
