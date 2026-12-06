# Database-backed sessions, session tracking, and revocation

Branch: `feat/db-backed-sessions`

Status: implemented

## Goal

Move **authenticated** sessions into SQLite so that we can:

1. List a user's active sessions (device, IP, last active, current session).
2. Revoke one session, all other sessions, or every session.
3. Make logout actually revoke the server-side record.
4. Remove the README's "a captured cookie cannot be revoked" limitation.
5. Keep anonymous visitors out of the database: no empty rows for CSRF-only
   login/register page visits.

## Design choice: hybrid session store (recommended)

Two payload shapes in the existing single `__session` cookie:

| Visitor state                                   | Where session data lives | Cookie payload      |
| ----------------------------------------------- | ------------------------ | ------------------- |
| Anonymous (CSRF token, invitation token, flash) | Signed cookie, as today  | cookie-storage JSON |
| Authenticated (everything, including auth)      | SQLite row               | `db:<session-id>`   |

No second cookie, no schema for anonymous sessions, and the CSRF middleware is
untouched. The only anonymous cookie that gets written is the one that carried a
CSRF token, which is the same behaviour the app has today.

### Why not a separate CSRF cookie?

It is possible, but it means replacing the stock synchronizer-token middleware:
`remix/middleware/csrf` is hard-wired to `getCsrfToken(context)` reading
`session._csrf`, so a cookie-backed token needs either a fork of that middleware
or a pre/post middleware pair that copies the token in and out of the session.
On top of that it adds a second cookie to every form page. The hybrid adapter
keeps the security-critical CSRF path unchanged and only swaps the storage seam.

### Why not persist anonymous sessions with a short TTL?

It works, but every login-page visit writes a row whose only content is a CSRF
token, and cleanup has to run forever. Those rows would also show up in any
"all sessions" query unless filtered by `user_id is not null`. The hybrid keeps
the table semantically honest: one row = one real signed-in session.

## What the installed Remix docs say

Reference material used for this plan:

- `node_modules/remix/INDEX.md` → session entries
- `node_modules/remix/guides/10-auth-sessions-security.md`
- `node_modules/remix/src/session/README.md`
- `node_modules/remix/src/session-middleware/README.md`
- `node_modules/@remix-run/session/src/fs-storage.ts` (reference implementation)
- `node_modules/@remix-run/session-middleware/dist/lib/session.js`
- `node_modules/@remix-run/csrf-middleware/dist/lib/csrf.js`

Key points:

- `remix/session` exposes:

  ```ts
  interface SessionStorage {
    read(cookie: string | null): Promise<Session>;
    save(session: Session): Promise<string | null>;
  }
  ```

  `save` returns `null` when nothing should be written, `''` when the session
  was destroyed, and the new cookie value otherwise.

- Shipped strategies are memory, cookie, filesystem, Redis, and Memcache. There
  is **no SQL strategy**, so we implement the interface ourselves.
- `session(cookie, storage)` owns the cookie and `Set-Cookie`. When a lifetime
  is configured, it wraps whatever the storage returns as
  `JSON.stringify({ value, expires })` before signing, and unwraps it before
  calling `read`. The storage only ever sees the inner opaque value, so a
  `db:` prefix is safe.
- `completeAuth()` already calls `session.regenerateId(true)`, which sets
  `session.deleteId`. The adapter must delete the old row on save. This is how
  login, organization switch/create, and invitation acceptance rotate ids.
- `session.destroy()` + `save` must clear the cookie and remove the row.
- Cookie `maxAge` is 7 days (`app/session/index.ts`); the row needs its own
  `expires_at` using the same constant.

## Current state

- `app/session/index.ts` builds a signed `__session` cookie and a
  `createCookieSessionStorage()`. The cookie contains the whole session payload.
- `app/router.ts` accepts `sessionStorage` as an option and defaults to the
  cookie store. Middleware order is:
  `logger → compression → static → loadDatabase → rateLimiter → formData →
session → auth → csrf → asyncContext → csp → render`.
- `test/router.ts` injects `createMemorySessionStorage()` because cookie storage
  cannot revoke; tests can opt into the production path with
  `sessionStorage: undefined`.
- `POST /logout` calls `session.destroy()`.
- `README.md` documents the revocation limitation explicitly.

## Proposed design

### 1. Schema — migration `0005_create_sessions`

`db/migrations/0005_create_sessions/up.sql`:

```sql
create table sessions (
  id text primary key not null,
  user_id text not null references users(id) on delete cascade,
  data text not null,
  ip text,
  user_agent text,
  created_at text not null,
  last_seen_at text not null,
  expires_at text not null
);

create index sessions_user_last_seen_idx
  on sessions(user_id, last_seen_at);

create index sessions_expires_at_idx
  on sessions(expires_at);
```

`down.sql` drops the indexes and the table.

Notes:

- `user_id` is **not null**: a row exists only for a real signed-in session.
- `data` is `JSON.stringify(session.data)` — the same tuple the filesystem
  backend stores (`[valueData, flashData]`).
- `user_id` is duplicated out of `data` so "list this user's sessions" is an
  indexed query instead of a JSON scan.
- ISO-8601 text timestamps match the rest of the schema.
- `on delete cascade` means deleting a user removes their sessions.

### 2. Typed table

Add to `app/data/tables.ts`:

```ts
export const sessions = table({
  name: "sessions",
  columns: {
    id: c.text(),
    user_id: c.text().notNull(),
    data: c.text().notNull(),
    ip: c.text().nullable(),
    user_agent: c.text().nullable(),
    created_at: c.text().notNull(),
    last_seen_at: c.text().notNull(),
    expires_at: c.text().notNull(),
  },
});

export type SessionRow = TableRow<typeof sessions>;
```

### 3. Hybrid `SessionStorage` adapter

New file `app/session/storage.ts`.

```ts
const DB_PREFIX = "db:";
```

`read(cookie)`:

1. `null` / `''` → new `createSession()`.
2. `db:<id>`:
   - row exists and not expired → `createSession(id, JSON.parse(row.data))`,
     mark the instance as DB-backed.
   - row missing or expired → delete stale row, new `createSession()`
     (this is what makes revocation immediate).
3. anything else → anonymous cookie-storage JSON (or a new session if the
   payload is invalid).

`save(session)`:

1. `session.destroyed` → delete the row if this instance came from the DB,
   return `''`.
2. `session.get("auth")` is set → upsert the row, return `db:${session.id}`.
   - handle `session.deleteId` first (rotation deletes the old row).
3. DB-backed instance with no `auth` (identity invalidated) → delete the row,
   then fall back to the anonymous cookie payload.
4. Anonymous session → cookie-storage `save` (JSON, `null` if clean).

Implementation details:

- Track DB-backed instances with a `WeakSet<Session>` populated in `read`, so
  `save` can tell whether a row exists without a query.
- Derive `user_id` from `session.get("auth")?.userId`.
- Upsert with `created_at` only on insert; update `data`, `user_id`, `ip`,
  `user_agent`, `last_seen_at`, `expires_at` on conflict.
- Reuse `createCookieSessionStorage()` for the anonymous branch instead of
  re-implementing JSON encoding.
- Read path compares `expires_at <= now` and deletes first.
- `requestMeta` is injected so the adapter stays request-agnostic and testable.

Transition cases:

- **Login:** read anonymous cookie → `completeAuth()` regenerates id and sets
  `deleteId` to the anonymous id → save sees `auth` → upsert new row → cookie
  becomes `db:<new-id>`.
- **Logout:** read `db:<id>` → `destroy()` → save deletes row and returns `''`.
- **Org switch/create, invitation accept:** `completeAuth()` rotates the id →
  save deletes the old row and upserts the new one.
- **Revoked row:** next request with `db:<id>` finds nothing → new anonymous
  session, so the user is signed out.

### 4. Wiring and request metadata

- `app/session/index.ts`:
  - Keep `sessionCookie` and secret logic unchanged.
  - Replace the module-level cookie storage export with
    `createAppSessionStorage(database)` that supplies `requestMeta`.
  - Keep the `ttlMs` constant next to the cookie `maxAge` so they cannot drift.
- `app/router.ts`:
  - Default `sessionStorage` becomes
    `createAppSessionStorage(options.database ?? db)`.
  - Move `asyncContext()` **before** `session()` so `getContext()` works inside
    `read`/`save`. `asyncContext()` is `storage.run(context, next)`, so anything
    outside it (including the session save after `next`) cannot see the context.
  - `requestMeta` reads `getContext().request` and the adapter-supplied client
    address, with a `try/catch` for direct non-middleware use.
- Extract the request → client-address `WeakMap` currently private to
  `app/middleware/rate-limit.ts` into a shared helper
  (`app/middleware/client-address.ts`) with `setClientAddress` and
  `getClientAddress`. The rate limiter keeps its "never trust forwarded headers"
  rule; session IP tracking uses the same adapter value, so it cannot be spoofed.
- `app/middleware/session-activity.ts` (new):
  - Runs after `auth`; only touches rows for authenticated requests.
  - Calls `touchSession` with `last_seen_at`, `ip`, `user_agent`.
  - Needed because `save` only runs when the session is dirty; read-only GETs
    would otherwise never update "last active".
  - Start unthrottled (one small SQLite `UPDATE` per authenticated request) and
    add a per-session throttle (e.g. 60 s) if profiling justifies it.

### 5. Data helpers

New file `app/data/sessions.ts`:

- `listSessionsForUser(db, userId)` — newest `last_seen_at` first.
- `findSession(db, id)`.
- `touchSession(db, id, { userId, ip, userAgent, now })` — updates metadata.
- `deleteSessionForUser(db, id, userId)` — scoped delete, returns affected count.
- `deleteOtherSessionsForUser(db, userId, exceptId)`.
- `deleteAllSessionsForUser(db, userId)`.
- `deleteExpiredSessions(db, now)` — opportunistic cleanup; call from the
  activity middleware at most once per hour, or expose as a script.
- `publicSession(row, currentId)` — maps a row to `{ id, device, ip, lastSeen,
createdAt, current }` for the page. Session `data` never reaches the UI.

Device label: a tiny, dependency-free user-agent summarizer (browser + OS);
fall back to the raw `user_agent` or "Unknown device".

### 6. Routes and UI

Add to `app/routes.ts` under `app.settings`:

```ts
security: {
  index: get("/app/:organizationId/settings/security"),
  revokeSession: post(
    "/app/:organizationId/settings/security/sessions/:sessionId/revoke",
  ),
  revokeOtherSessions: post(
    "/app/:organizationId/settings/security/sessions/revoke-others",
  ),
  revokeAllSessions: post(
    "/app/:organizationId/settings/security/sessions/revoke-all",
  ),
},
```

Add `security/controller.tsx` + `security/page.tsx`:

- `requireAccount` + `requireOrganization`, same as the other settings pages.
- GET lists the user's sessions; the current one is marked "This device".
- Show device, **full IP** (confirmed), created, last active.
- Buttons (with `_csrf`):
  - Revoke one non-current session.
  - "Sign out other devices".
  - "Sign out everywhere" (deletes all rows, then `session.destroy()`,
    redirects home).
- After revoking one/others, flash a notice and redirect back to the page.
- All deletes are scoped by `user_id`; a request for another user's session is a
  no-op or 404, never a cross-account revoke.
- Add `"security"` to `SettingsNav` (`current` union, label "Security", visible
  to every role).

### 7. Logout paths

- Current browser: existing `POST /logout` → `session.destroy()` deletes the row
  and clears the cookie.
- One device: `deleteSessionForUser` scoped to the owner.
- Other devices: keeps the current row.
- Everywhere: deletes all rows for the user, including the current one.

## Security considerations

- Keep the cookie signed. The DB is the source of truth for authenticated
  sessions, but signing still rejects invented ids before a DB lookup.
- Anonymous sessions remain client-held and signed; they contain only a CSRF
  token, flash, and possibly an invitation token, never credentials.
- Session ids come from `crypto.randomUUID()` (122 random bits). Do not expose
  them in logs. They appear in server-rendered HTML/URLs for revocation; that is
  acceptable because the page is same-origin, CSRF-protected, and an XSS that
  could read them already acts as the user.
- Login already rotates the id with `regenerateId(true)`, so the old row is
  deleted. Add a regression test that an old `db:<id>` cookie stops working.
- The signed cookie's `maxAge` and the row `expires_at` should use one constant.
- IP comes only from the adapter-bound client address (`TRUST_PROXY` decides
  whether the proxy headers feed that address); never read `X-Forwarded-For`
  directly.
- Do not render `data`; only the public row projection.
- Expired rows are deleted on read and swept opportunistically; authenticated
  sessions are bounded by the 7-day cookie lifetime anyway.

## Testing plan

Storage unit tests (`app/session/storage.test.ts`) against an in-memory DB:

- anonymous save writes a cookie value and **no DB row**.
- authenticated save inserts a row and returns `db:<id>`.
- clean authenticated save returns `null` and does not write.
- `destroy()` deletes the row and returns `''`.
- `regenerateId(true)` deletes the old row and writes the new one.
- expired row is deleted and treated as missing (revoked).
- `user_id` is read from `session.get("auth")`.

Route tests:

- visiting `/login` or `/register` sets a CSRF cookie value but creates **zero**
  `sessions` rows.
- login creates exactly one authenticated row with `ip`/`user_agent`.
- logout deletes the row and a replayed old cookie starts a fresh session.
- "revoke others" keeps the current session and removes the rest.
- a second user cannot revoke the first user's session.
- organization switch rotates the id and moves the row (old id gone).
- CSRF is required on all three POST revoke routes.

E2E (`test/e2e/`):

- Two browser contexts log in as the same user; from context A, "sign out
  other devices" logs context B out on its next request.

Update `test/router.ts`:

- Default to `createAppSessionStorage(database)` so tests exercise the real
  store and can inspect rows.
- Keep the ability to pass a memory/cookie store explicitly for focused tests.
- Update the old `sessionStorage: undefined` test (currently "production
  cookie store") to assert server-side revocation instead.

## Rollout / compatibility

We are pre-release, so no compatibility work:

- Delete `db/users.sqlite` whenever the schema changes during development, then
  run `npm run db:migrate` or `npm run db:seed`.
- No legacy-cookie parsing, no backfill, no one-time forced sign-out.
- Migration is additive but can be applied to a fresh database.

Update `README.md`:

- Authenticated sessions are server-side rows; signing out revokes the row.
- Anonymous visitors still carry their CSRF/invitation state in the signed
  cookie and create no database rows.
- Multi-replica deployments share authenticated session state through the shared
  database.
- Session tracking fields and their privacy caveats.

## Files touched (expected)

```
db/migrations/0005_create_sessions/up.sql
db/migrations/0005_create_sessions/down.sql
app/data/tables.ts                     # sessions table + type
app/data/sessions.ts                   # queries and scoped deletes
app/session/storage.ts                 # hybrid SessionStorage implementation
app/session/index.ts                   # createAppSessionStorage + TTL
app/middleware/client-address.ts       # shared address map
app/middleware/rate-limit.ts           # use shared helper
app/middleware/session-activity.ts     # last_seen / ip / ua touch
app/router.ts                          # default storage + middleware order
app/routes.ts                          # security settings routes
app/actions/app/settings/settings-nav.tsx
app/actions/app/settings/security/controller.tsx
app/actions/app/settings/security/page.tsx
app/actions/app/settings/security/controller.test.ts
app/session/storage.test.ts
test/router.ts                         # default to hybrid storage
README.md
```

## Implementation checklist

- [x] Create migration `0005_create_sessions` (up + down).
- [x] Add `sessions` table type to `app/data/tables.ts`.
- [x] Implement the hybrid storage adapter (anonymous cookie / auth DB).
- [x] Add `createAppSessionStorage` and wire it as the router default.
- [x] Add request metadata middleware (`sessionRequestMeta`) so the store can
      record IP/user agent without a circular router type.
- [x] Extract `client-address` helper and reuse it for IP capture.
- [x] Add `touchSession` activity middleware.
- [x] Add `app/data/sessions.ts` query/revoke helpers.
- [x] Add Security settings page + routes + nav entry.
- [x] Add storage, route, and e2e tests (including "no row for anonymous GET").
- [x] Update `test/router.ts` default storage.
- [x] Update README (revocation, anonymous sessions, deployment, privacy).
- [x] Run `npm run typecheck`, `npm run test:fast`, `npm run test:e2e`.
- [x] Run `bun fmt --ignore-pattern ".agents/**"`.

## Decisions (confirmed)

1. **First cut includes the full flow:** DB table, hybrid storage, tracking
   middleware, Security settings page, and revoke actions.
2. **Anonymous visitors create no DB rows.** Their CSRF/invitation state stays
   in the signed cookie, as it does today.
3. **Show the full client IP** to the session owner.
4. **"Sign out everywhere" ends the current device too**: delete all rows,
   destroy the current session, redirect home.
5. **Session id in URLs is accepted** for the first cut. It is same-origin,
   CSRF-protected, and an XSS that could read it already acts as the user.
6. **No compatibility layer.** Development databases can be deleted and
   recreated.
