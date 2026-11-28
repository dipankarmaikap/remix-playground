import { randomBytes, randomUUID, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto'
import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import { DatabaseSync, type StatementSync } from 'node:sqlite'
import { promisify } from 'node:util'

// Cast pins the 3-argument callback overload of the overloaded crypto.scrypt.
const scrypt = promisify(scryptCallback) as (
  password: string,
  salt: string,
  keylen: number,
) => Promise<Buffer>

// A fixed, precomputed scrypt hash (salt '000...0' of 'unused-dummy-password').
// Verifying unknown emails against this keeps login timing comparable whether
// or not an account exists, without revealing account state.
const DUMMY_PASSWORD_HASH =
  '00000000000000000000000000000000:9a866a2a3782460000f15e0a792196c83e317d02bf77fffe1db3098e9661fd99a7f4697f33a5f6f9cd07109a77108b52e9626aa7d63dc695619d2b0b90d3f372'

export interface User {
  id: string
  name: string
  email: string
  createdAt: string
}

interface UserRecord extends User {
  passwordHash: string
}

interface Store {
  db: DatabaseSync
  insertUser: StatementSync
  selectByEmail: StatementSync
  selectById: StatementSync
}

let store: Store | undefined

function defaultPath(): string {
  return (
    process.env.USERS_DB_PATH ??
    (process.env.NODE_ENV === 'test' ? ':memory:' : 'db/users.sqlite')
  )
}

/**
 * Open (or reopen) the user store. Call explicitly from the server before
 * listening, or from tests with ':memory:' before issuing requests. Importing
 * this module has no filesystem or database side effects.
 */
export function initUserStore(path?: string): void {
  closeUserStore()

  let dbPath = path ?? defaultPath()
  if (dbPath !== ':memory:') {
    mkdirSync(dirname(dbPath), { recursive: true })
  }

  let db = new DatabaseSync(dbPath)
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      created_at TEXT NOT NULL
    )
  `)

  store = {
    db,
    insertUser: db.prepare(
      `INSERT INTO users (id, name, email, password_hash, created_at) VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(email) DO NOTHING`,
    ),
    selectByEmail: db.prepare(
      'SELECT id, name, email, created_at AS createdAt, password_hash AS passwordHash FROM users WHERE email = ?',
    ),
    selectById: db.prepare(
      'SELECT id, name, email, created_at AS createdAt FROM users WHERE id = ?',
    ),
  }
}

/** Close the store exactly once during shutdown. Safe to call when unopened. */
export function closeUserStore(): void {
  store?.db.close()
  store = undefined
}

/** Lazily open the default store on first use if nothing initialized it. */
function getStore(): Store {
  if (!store) {
    initUserStore()
  }
  return store!
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase()
}

async function hashPassword(password: string): Promise<string> {
  let salt = randomBytes(16).toString('hex')
  let hash = (await scrypt(password, salt, 64)).toString('hex')
  return `${salt}:${hash}`
}

async function verifyPasswordHash(passwordHash: string, password: string): Promise<boolean> {
  let [salt, storedHash] = passwordHash.split(':')
  if (!salt || !storedHash) return false

  let expected = Buffer.from(storedHash, 'hex')
  if (expected.length !== 64) return false

  let actual = await scrypt(password, salt, expected.length)
  return expected.length === actual.length && timingSafeEqual(expected, actual)
}

export async function createUser(input: {
  name: string
  email: string
  password: string
}): Promise<User | null> {
  let { insertUser } = getStore()
  let user: User = {
    id: randomUUID(),
    name: input.name,
    email: normalizeEmail(input.email),
    createdAt: new Date().toISOString(),
  }

  let result = insertUser.run(
    user.id,
    user.name,
    user.email,
    await hashPassword(input.password),
    user.createdAt,
  )

  return Number(result.changes) === 0 ? null : user
}

/**
 * Login data boundary: verifies credentials and returns only the public user.
 * The stored hash never leaves this module.
 */
export async function verifyCredentials(
  email: string,
  password: string,
): Promise<User | undefined> {
  let { selectByEmail } = getStore()
  let record = selectByEmail.get(normalizeEmail(email)) as UserRecord | undefined
  let valid = await verifyPasswordHash(record?.passwordHash ?? DUMMY_PASSWORD_HASH, password)

  if (!record || !valid) return undefined

  let { passwordHash: _passwordHash, ...user } = record
  return user
}

export function findUserById(id: string): User | undefined {
  let { selectById } = getStore()
  return selectById.get(id) as User | undefined
}
