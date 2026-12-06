# Remix Playground

[![CI](https://github.com/dipankarmaikap/remix-playground/actions/workflows/ci.yml/badge.svg)](https://github.com/dipankarmaikap/remix-playground/actions/workflows/ci.yml)

A small Remix app with local email/password authentication and multi-tenant,
organization-based RBAC: a public home page, login and register forms, a gated
dashboard, organization switching, member invitations, role management, and logout.

## Routes

- `GET /` — home page; shows a sign-in link for guests and a sign-out form for signed-in users.
- `GET /login` / `POST /login` — sign in with email and password.
- `GET /register` / `POST /register` — create a local account.
- `GET /app` — redirects to the active organization's dashboard.
- `GET /app/:organizationId/dashboard` — protected dashboard for that organization.
- `GET /app/organizations` — the user's organizations, with role and switching.
- `GET /app/organizations/new` — the organizations page with the create-organization drawer open.
- `POST /app/organizations/new` — create an organization and become its owner.
- `POST /app/organizations/switch` — change the active organization in the session.
- `GET /app/:organizationId/settings/profile` / `POST /app/:organizationId/settings/profile` — edit the account name.
- `GET /app/:organizationId/settings/organization` / `POST /app/:organizationId/settings/organization` — rename the organization.
- `POST /app/:organizationId/settings/organization/delete` — owner-only deletion with an explicit confirmation checkbox.
- `GET /app/:organizationId/settings/members` — members table, invite drawer, row actions (edit role and remove), and pending invitations.
- `POST /app/:organizationId/settings/members/invite` — create a tokenized invitation link.
- `POST /app/:organizationId/settings/members/:userId/role` — change a member's role.
- `POST /app/:organizationId/settings/members/:userId/remove` — remove a member.
- `POST /app/:organizationId/settings/members/invitations/:invitationId/cancel` — cancel a pending invitation.
- `GET /invitations/:token` / `POST /invitations/:token/accept` — view and accept an invitation.
- `POST /logout` — destroys the session and redirects home.
- `GET /assets/*path` — serve allow-listed static assets.
- `GET /health` — small `no-store` JSON probe for platform health checks.

## Layout

- `app/routes.ts` defines the shared route contract used by server and browser modules for type-safe hrefs.
- `app/router.ts` wires routes to controllers and installs the standard Remix middleware and component renderer used by actions.
- `app/actions/controller.tsx` owns the top-level route actions (home, logout, assets, health); `app/actions/login/` and `app/actions/register/` each hold a controller, page, and form schema, while `app/actions/invitations/` holds a controller and page. Colocated controller tests are router-level tests.
- `app/actions/app/` owns the authenticated area and mirrors the nested `routes.app` map: `controller.tsx` redirects `/app`, while `dashboard/`, `organizations/` (with `new/`), and `settings/` (with `profile/`, `organization/`, and `members/`) each colocate their controller, page, and schema. The members route also holds its invite drawer and its browser-safe row actions (`public/member-actions.tsx`). `app/actions/app/shell.tsx` renders the signed-in layout.
- `app/actions/document.tsx`, `app/actions/shell.tsx`, and `app/actions/home/page.tsx` render the document wrapper, public/auth shell, and home page. `app/utils/response-headers.ts` holds the shared `no-store` header set.
- `app/actions/public/` contains the browser runtime entry (`entry.ts`) and the interactive client entries: `PasswordField` (show/hide toggle), `FocusError` (focus after validation failures), and `FocusNotice` (focus the flash notice after a redirect).
- `app/ui/` holds shared UI components and server styles (`styles.ts`, `email-field.tsx`, `form-error.tsx`, `notice.tsx`, `sign-out-form.tsx`, `logo.tsx`); `app/ui/public/styles.ts` holds the styles imported by browser entries (and re-exported by `styles.ts`), and `app/ui/public/drawer.tsx` is the shared right-side modal drawer used by member invitations and role editing.
- `app/data/tables.ts` describes the `users`, `password_credentials`, `organizations`, `memberships`, and `invitations` tables with `remix/data-table`; password hashes live in their own table, so a row loaded from `users` cannot contain one. A `beforeWrite` hook normalizes emails for every data-table write; raw SQL bypasses hooks, so migration `0003` also enforces case-insensitive uniqueness in SQLite.
- `app/db.ts` opens SQLite and loads SQL migrations and the seed; `app/middleware/database.ts` puts that connection on each request as `context.db`. Data modules under `app/data/` take a `Database` argument and use typed queries, relations, and transactions. `db/migrations/` and `db/seed.sql` hold the schema and seed data.
- `app/data/rbac.ts` holds the fixed roles (`owner`, `admin`, `member`) and the permission matrix; `app/data/identity.ts` resolves the request identity (user plus active organization and role) from the session. `app/middleware/authorization.ts` provides `requireAccount()`, `requireOrganization()`, and `requirePermission()` gates.
- `app/session/index.ts` owns the signed cookie session and validates the session secret at startup; its test sits beside it as `app/session/index.test.ts`. `app/config.ts` reads `TRUST_PROXY` / `PUBLIC_ORIGIN` and validates all ports once at startup, failing before the server listens.
- `app/middleware/rate-limit.ts` throttles the login and register endpoints.
- `app/assets.ts` owns the server-side asset pipeline used by the asset route and render middleware. Its mapping and access rules are loaded from the `assets` section of `remix.json`, so the server and `remix assets` CLI share one configuration; the script entry is resolved per request so watch/HMR changes are never stale.
- `test/` holds shared helpers used by the route tests.
- Root `public/` contains static files served unchanged from the app root.

## Auth and data

Authentication is entirely local: accounts live in a SQLite database, and there
is no external identity provider, email verification, or password recovery.
Passwords are hashed with scrypt; sessions are signed cookies (`HttpOnly`,
`SameSite=Lax`, seven-day lifetime) whose ID is regenerated on sign-in.

- **`SESSION_SECRET` is required everywhere except tests.** `npm run dev`,
  `npm run hmr`, and `npm run start` fail at startup with a clear error if it is
  missing or empty, shorter than 32 characters, or equal to a published demo,
  test, or example placeholder. `npm test` (`NODE_ENV=test`) uses a test-only
  fallback, so no secret is needed to run the suite.
  - Copy `.env.example` to `.env` and set a long random value. `.env` is
    gitignored and loaded automatically by the dev, hmr, and start scripts.
  - Generate a secret with either command, then paste the output as
    `SESSION_SECRET=<value>`:
    ```sh
    openssl rand -hex 32
    node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
    ```
- **`USERS_DB_PATH` is optional** and defaults to `db/users.sqlite`. The file
  (and its `db/` directory) is created automatically on first run. Under
  `NODE_ENV=test` the default is `:memory:` instead, so each test run uses a
  fresh in-memory database and never touches the development database file; an
  explicit `USERS_DB_PATH` still takes precedence.
- **Schema and migrations:** `db/migrations/0001_create_users/{up,down}.sql` creates `users` (unique email) and `password_credentials` (foreign key to `users(id) on delete cascade`); `0002_create_organizations/{up,down}.sql` adds `organizations`, `memberships` (unique per user and organization, role constrained to `owner`/`admin`/`member`), and `invitations` (SHA-256 token hash, pending uniqueness per email, cascading deletes). `0003_harden_identity_indexes/{up,down}.sql` normalizes existing emails, adds case-insensitive unique indexes on `lower(trim(email))` for users and pending invitations, and indexes memberships by `(organization_id, created_at)`. `app/db.ts` applies pending migrations via `db.migrate()` during startup, before the server listens; `data_table_migrations` journals them. To evolve the schema, add a new numbered migration rather than editing an applied one.
- **Seed:** `db/seed.sql` inserts a development-only account (`ada@example.com` / `demo-password`) and a demo organization owned by it. The four statements are idempotent and key the credential, organization, and membership rows on the account's email, so the seed also works when `ada@example.com` already exists under a different id. Load it with `npm run db:seed`, which refuses to run when `NODE_ENV=production`; the raw `remix db seed` command does not add that guard.
- **Rate limiting:** `app/middleware/rate-limit.ts` throttles unsafe methods on
  `/login` and `/register`. The Node adapter binds its client address (the
  connection address, or trusted forwarded headers when `TRUST_PROXY=1`) to the
  request with `setClientAddress()`; no request header is read, so a direct
  `router.fetch()` caller cannot choose a bucket with a spoofed header. Expired
  buckets are swept on each request and growth is capped.
- **Registration enumeration:** a duplicate email returns the same generic
  message and `400` as any other rejected sign-up. Because a successful sign-up
  also creates a session, the success path still differs from failure, so the
  form can reveal whether an email is registered. This is an accepted tradeoff
  without an email-verification step; the rate limiter above is the mitigation.
- **Database on request context:** `loadDatabase()` installs the shared connection as `context.db`; the auth scheme and actions read it from context instead of importing a global store. Tests call `createTestRouter(t)`, which injects a separate migrated `:memory:` database with `t.after(...)` cleanup, so no test touches the development database.
- **List limits:** the members page shows the first 200 members (oldest first) and the 100 newest pending invitations, with a visible note when either list is capped. Identity resolution also loads at most 100 organizations per user; organizations beyond that limit are not reachable through the switcher or organization URLs. Pagination is intentionally not implemented.
- **Where the auth code lives:** `app/data/users.ts` (user storage and password
  verification), `app/session/index.ts` (signed cookie session plus secret
  validation), `app/actions/login/` and `app/actions/register/` (credentials
  parsing and form pages), `app/actions/app/controller.tsx` (`/app` redirect),
  `app/actions/app/dashboard/` (dashboard gating and logout links),
  `app/middleware/rate-limit.ts` (auth endpoint throttling), and
  `app/middleware/csrf.ts` (token and origin checks on unsafe requests).

## Organizations and RBAC

Every account gets a personal organization with the `owner` role at registration.
A user can belong to several organizations; the session stores the active
organization's id alongside the user id, and every request resolves the current
user, active organization, and role from the database. If the stored id is stale
or the membership was revoked, resolution falls back to the user's first
membership. Role changes and removals therefore take effect immediately, and no
trusted role data lives in the browser cookie. Visiting another membership's
organization URL selects that organization for the request only; the active
organization changes through the switch action. Account repair (creating a
personal organization when none remain) happens on login and after deleting the
last organization, so authenticated reads never write.

Roles are fixed and checked through one permission matrix in `app/data/rbac.ts`:

| Permission            | Owner | Admin | Member |
| --------------------- | :---: | :---: | :----: |
| `organization:read`   |   ✓   |   ✓   |   ✓    |
| `organization:update` |   ✓   |   ✓   |        |
| `organization:delete` |   ✓   |       |        |
| `members:read`        |   ✓   |   ✓   |   ✓    |
| `members:invite`      |   ✓   |   ✓   |        |
| `members:update`      |   ✓   |   ✓   |        |
| `members:remove`      |   ✓   |   ✓   |        |

Owners can manage any role; admins can manage admins and members but cannot
assign `owner`, and nobody can remove or demote the last owner. The session ID is
rotated with `completeAuth()` on organization creation, switching, and
invitation acceptance so a privilege change cannot be replayed with an old
session id.

Invitations are created by owners/admins for an email address and a non-owner
role. Only the SHA-256 hash of the random token is stored; the raw token appears
once in the generated link on the members page. Visiting the link while signed
out remembers it in the session, and login/register return to it afterwards.
Acceptance requires being signed in with the invited email address. Invitations
expire after seven days and are superseded when a new invitation is issued to
the same email in the same organization. No email is sent by the app — share the
link yourself.

## Production and deployment considerations

In production the session cookie is issued with the `Secure` attribute, so
browsers only send it over HTTPS; outside production, `PUBLIC_ORIGIN=https://…`
also enables it. `NODE_ENV=production` also rejects a plain-HTTP
`PUBLIC_ORIGIN` at startup instead of silently disabling `Secure`. Behind a
TLS-terminating proxy, set
`TRUST_PROXY=1` so the adapter builds the request URL from the proxy's
`Forwarded` / `X-Forwarded-*` headers: CSRF's same-origin check then compares
`Origin` against the client-facing HTTPS origin instead of the internal HTTP
one. Only enable `TRUST_PROXY` when every request arrives through a proxy that
overwrites those headers; otherwise clients could spoof the origin and their
address. If the proxy does not forward protocol/host headers, set
`PUBLIC_ORIGIN=https://your-host` instead to pin the CSRF origin. Plain-HTTP
local development via `npm run dev` or `npm run hmr` intentionally omits
`Secure` and works without a proxy.

The router starts with `logger()` and `compression()`, so early responses are
logged and compressible responses (including static files) are negotiated. The
logger redacts the token segment of `/invitations/*` URLs before logging; still
treat any unredacted invitation URL — in process or proxy access logs — as a
bearer credential. Root `public/` files are served with a bounded one-hour
`Cache-Control` plus validators; fingerprinted asset modules carry their own
cache policy, and personalized HTML remains `no-store`.

All ports (`PORT`, `HMR_PORT`, `APP_PORT`, `HMR_PROXY_PORT`) must be integers in
1–65535. Invalid values fail in `readAppConfig()` before the server listens.

On `SIGINT` or `SIGTERM`, `serve()` from `remix/node-fetch-server` immediately
closes idle and speculative connections and stops accepting new ones, then
drains in-flight requests before the app closes the asset watcher and database.
Production waits up to 30 seconds for requests to finish; set
`SHUTDOWN_GRACE_MS` to override that grace period. A second signal closes all
remaining connections immediately.

Sessions are held in signed cookies, so the session data itself is client-held;
rate-limit counters are held in process memory. Only the rate-limit counters are
process-local: this setup assumes a single Node process. If you deploy multiple
replicas, browsers can still present their cookie but the counters will not be
shared between instances. Moving rate limits to shared storage such as Redis or
a database — or using sticky sessions — is a tracked deployment consideration,
not something this app implements yet.

Because the session data lives in the signed cookie, signing out clears the
browser's copy but cannot revoke a copy captured earlier. Treat a leaked session
cookie as valid until it expires; server-side revocation would require a shared
session store.

## CI

`.github/workflows/ci.yml` runs on every pull request, on pushes to `main`, and
on demand. It installs dependencies with `npm ci`, runs `npm run typecheck` and
`npx remix doctor`, installs Chromium with `npm run test:install`, then runs
`npm run test:fast` (server and browser tests) followed by `npm run test:e2e`.
The Playwright browser cache is reused between runs (keyed on
`package-lock.json`), though the apt dependencies are still installed each time.
The job reports as the **Typecheck and test** check, and no `SESSION_SECRET` is
needed because tests force `NODE_ENV=test`.

To block merges until CI is green, add a branch protection rule (or ruleset) for
`main` requiring the **Typecheck and test** status check to pass. Workflow files
cannot create that rule themselves; it lives under Settings → Branches in the
GitHub repository.

## Commands

```sh
npm i
npm run test:install
npm run dev
npm run hmr
npm run start
npm test
npm run test:fast
npm run test:e2e
npm run typecheck
npx remix doctor
npm run db:migrate
npm run db:status
npm run db:seed
npx remix assets
```

The `db:*` scripts are development commands: they use the `remix.json` SQLite
adapter, which reads `USERS_DB_PATH` (default `db/users.sqlite`). Tests never
call them — `createTestRouter(t)` builds its own migrated `:memory:` database,
which is why `app/db.ts` also defaults to `:memory:` under `NODE_ENV=test`.

Use `npm run hmr` for live server and browser updates; `npm run dev` only watches and restarts the server. `npm run start` runs in production mode without a separate build step. `npm run test:fast` covers server and browser tests, while `npm run test:e2e` runs the Playwright journeys; `npm test` runs both. A fresh checkout needs the browser binary and its OS libraries:
`npm run test:install` (equivalent to `npx playwright install --with-deps chromium`). CI should run that step before the test commands; it is deliberately not a `postinstall` hook.
