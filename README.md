# Remix Playground

[![CI](https://github.com/dipankarmaikap/remix-playground/actions/workflows/ci.yml/badge.svg)](https://github.com/dipankarmaikap/remix-playground/actions/workflows/ci.yml)

A small Remix app with local email/password authentication and multi-tenant,
organization-based RBAC: a public home page, login and register forms, a gated
dashboard, organization switching and creation, member invitations and role
management, an organization-scoped clients resource, session management, and
logout.

Routes are defined in `app/routes.ts`, the shared server/browser contract for
type-safe hrefs. Controllers, pages, and form schemas are colocated under
`app/actions/` mirroring that tree; the authenticated area lives under
`/app/:organizationId/…`.

## Setup

Copy `.env.example` to `.env` and set `SESSION_SECRET`:

- **Required everywhere except tests.** `npm run dev`, `npm run hmr`, and
  `npm run start` fail at startup if it is missing, shorter than 32 characters,
  or a published demo/test placeholder. `npm test` (`NODE_ENV=test`) uses a
  test-only fallback, so the suite needs no secret.
- Generate one with either command and paste the output:
  ```sh
  openssl rand -hex 32
  node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
  ```
- **`USERS_DB_PATH` is optional**, defaulting to `db/users.sqlite` (created on
  first run). Under `NODE_ENV=test` the default is `:memory:` instead, so tests
  never touch the development database.
- **Schema:** migrations in `db/migrations/` are applied at startup by
  `app/db.ts`; append a new numbered migration rather than editing an applied
  one. `app/data/tables.ts` mirrors the SQL for typed queries.
- **Seed (development only):** `npm run db:seed` inserts
  `ada@example.com` / `demo-password` and a demo organization. The script
  refuses to run in production; the raw `remix db seed` command has no such
  guard.

## Commands worth knowing

See `package.json` for the full list. The ones whose behavior is not obvious
from their names:

- `npm run hmr` gives live server **and browser** updates; `npm run dev` only
  watches and restarts the server. `npm run start` runs in production mode
  without a separate build step.
- Run `npm run test:install` once on a fresh checkout to install the Playwright
  Chromium browser and its OS libraries (deliberately not a `postinstall`
  hook). `npm run test:fast` covers server and browser tests, `npm run
test:e2e` the Playwright journeys, and `npm test` runs both. Typechecking is
  a separate step: `npm run typecheck`.
- The `db:*` scripts are thin wrappers over the `remix.json` database config
  (which reads `USERS_DB_PATH`). Tests never use them; `createTestRouter(t)`
  builds its own migrated `:memory:` database.

## Accounts, sessions, organizations

Authentication is entirely local: accounts live in SQLite, passwords are hashed
with scrypt in a separate `password_credentials` table (so a row loaded from
`users` can never contain a hash), and there is no external identity provider,
email verification, or password recovery. A duplicate email at registration
returns the same generic `400` as any other rejected sign-up; because a
successful sign-up also signs the user in, existence can still be inferred —
an accepted tradeoff, mitigated by the rate limiter below.

Anonymous visitors keep CSRF and invitation state in the signed cookie only.
Once signed in, the session moves into the `sessions` table and the cookie
carries only its id, so signing out or revoking deletes the row and a captured
cookie stops working immediately. The seven-day lifetime slides with activity:
`last_seen_at` is written at most once a minute per session and expired rows
are swept roughly once an hour. The session id rotates on sign-in and
invitation acceptance, but deliberately not on organization switching or
creation — that grants no new permissions, and rotating would delete the
server-side row and sign out any request still carrying the previous cookie.

Every request re-resolves the user, active organization, and role from the
database (via `app/data/identity.ts`); no trusted role data lives in the
cookie, so role changes and removals take effect immediately. A stale or
revoked active-organization id falls back to the user's first membership.
Authenticated reads never write: creating a missing personal organization
("account repair") happens only on register, login, and organization deletion.
Visiting another membership's organization URL selects that organization for
the request only; the persisted active organization changes through the switch
action. Registration creates a personal organization with the `owner` role.

Roles are fixed (`owner`, `admin`, `member`) and checked against the permission
matrix in `app/data/rbac.ts` at every mutating action; the data layer
separately enforces who may manage which role — owners manage everyone, admins
cannot assign or touch `owner`, and nobody can remove or demote the last owner
(checked atomically in SQL, so a concurrent demotion cannot leave an
organization ownerless).

Invitations are created by owners/admins for an email address and a non-owner
role. Only the SHA-256 hash of the random token is stored; the raw token
appears once in the generated link. No email is sent — share the link yourself.
Visiting it while signed out remembers it across login/register; acceptance
requires being signed in with the invited email address. Invitations expire
after seven days and are superseded when a new invitation is issued to the same
email in the same organization.

Lists are capped with a visible truncation note rather than paginated (members
200; invitations, clients, and sessions 100), and identity resolution loads at
most 100 organizations per user — organizations beyond that are not reachable
through the switcher or organization URLs.

## Production and deployment considerations

In production the session cookie is issued with the `Secure` attribute, so
browsers only send it over HTTPS; outside production, `PUBLIC_ORIGIN=https://…`
also enables it, and production rejects a plain-HTTP `PUBLIC_ORIGIN` at startup
instead of silently disabling `Secure`. Behind a TLS-terminating proxy, set
`TRUST_PROXY=1` so the adapter builds the request URL from the proxy's
`Forwarded` / `X-Forwarded-*` headers and CSRF compares against the
client-facing origin — but only when every request arrives through a proxy that
overwrites those headers, otherwise clients could spoof the origin and their
address. Otherwise set `PUBLIC_ORIGIN=https://your-host` to pin the CSRF
origin. All ports (`PORT`, `HMR_PORT`, `APP_PORT`, `HMR_PROXY_PORT`) must be
integers in 1–65535 and are validated before the server listens.

On `SIGINT`/`SIGTERM` the server stops accepting new connections and drains
in-flight requests for up to 30 seconds (`SHUTDOWN_GRACE_MS` overrides); a
second signal closes everything immediately.

Rate-limit counters live in process memory and authenticated sessions in the
local SQLite file, so the app assumes a single Node process. A multi-replica
deployment needs a shared database for sessions (not a local SQLite file) and
shared storage (e.g. Redis) or sticky routing for rate limits.

Treat any unredacted invitation URL — in process or proxy access logs — as a
bearer credential; the logger redacts the token segment before logging.

## CI

CI (`.github/workflows/ci.yml`) runs on pull requests, pushes to `main`, and on
demand: typecheck, `remix doctor`, Chromium install, then the fast and e2e
suites. No `SESSION_SECRET` is needed because tests force `NODE_ENV=test`.
