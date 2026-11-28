import { randomBytes, randomUUID, scryptSync, timingSafeEqual } from 'node:crypto'
import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import { DatabaseSync } from 'node:sqlite'

let dbPath =
  process.env.USERS_DB_PATH ??
  (process.env.NODE_ENV === 'test' ? 'db/users.test.sqlite' : 'db/users.sqlite')

mkdirSync(dirname(dbPath), { recursive: true })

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

export interface User {
  id: string
  name: string
  email: string
  createdAt: string
}

interface UserRecord extends User {
  passwordHash: string
}

let insertUser = db.prepare(
  `INSERT INTO users (id, name, email, password_hash, created_at) VALUES (?, ?, ?, ?, ?)
   ON CONFLICT(email) DO NOTHING`,
)
let selectByEmail = db.prepare(
  'SELECT id, name, email, created_at AS createdAt, password_hash AS passwordHash FROM users WHERE email = ?',
)
let selectById = db.prepare(
  'SELECT id, name, email, created_at AS createdAt, password_hash AS passwordHash FROM users WHERE id = ?',
)

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase()
}

export function createUser(input: {
  name: string
  email: string
  password: string
}): User | null {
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
    hashPassword(input.password),
    user.createdAt,
  )

  if (Number(result.changes) === 0) return null
  return user
}

export function findUserByEmail(email: string): UserRecord | undefined {
  return selectByEmail.get(normalizeEmail(email)) as UserRecord | undefined
}

export function findUserById(id: string): User | undefined {
  let record = selectById.get(id) as UserRecord | undefined
  if (!record) return undefined
  let { passwordHash: _passwordHash, ...user } = record
  return user
}

export function verifyPassword(user: UserRecord, password: string): boolean {
  let [salt, storedHash] = user.passwordHash.split(':')
  if (!salt || !storedHash) return false

  let expected = Buffer.from(storedHash, 'hex')
  if (expected.length !== 64) return false

  let actual = scryptSync(password, salt, expected.length)
  return timingSafeEqual(expected, actual)
}

function hashPassword(password: string): string {
  let salt = randomBytes(16).toString('hex')
  let hash = scryptSync(password, salt, 64).toString('hex')
  return `${salt}:${hash}`
}
