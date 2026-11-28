# Remix Playground

[![CI](https://github.com/dipankarmaikap/remix-playground/actions/workflows/ci.yml/badge.svg)](https://github.com/dipankarmaikap/remix-playground/actions/workflows/ci.yml)

A small Remix app with local email/password authentication: a public home page,
login and register forms, a gated dashboard, and logout.

## Routes

- `GET /` — home page; shows a sign-in link for guests and a sign-out form for signed-in users.
- `GET /login` / `POST /login` — sign in with email and password.
- `GET /register` / `POST /register` — create a local account.
- `GET /dashboard` — protected; anonymous visitors are redirected to `/login` with a one-time notice.
- `POST /logout` — destroys the session and redirects home.
- `GET /assets/*path` — serve allow-listed static assets.
- `GET /health` — small `no-store` JSON probe for platform health checks.

## Layout

- `app/routes.ts` defines the shared route contract used by server and browser modules for type-safe hrefs.
- `app/router.ts` wires routes to controllers and installs the standard Remix middleware and component renderer used by actions.
- `app/actions/controller.tsx` owns the top-level route actions (home, dashboard, logout, assets); `app/actions/login/` and `app/actions/register/` each hold a controller, page, and form schema. `app/actions/controller.test.ts` is the root controller's router smoke test.
- `app/actions/home-page.tsx`, `app/actions/dashboard-page.tsx`, `app/actions/document.tsx`, and `app/actions/shell.tsx` render the route-owned UI; `app/actions/login/page.tsx` and `app/actions/register/page.tsx` render the auth forms. `app/actions/response-headers.ts` holds the shared `no-store` header set.
- `app/actions/public/` contains the browser runtime entry (`entry.ts`) and the interactive client entries: `PasswordField` (show/hide toggle), `FocusError` (focus after validation failures), and `FocusNotice` (focus the flash notice after a redirect).
- `app/ui/` holds shared UI components and server styles (`styles.ts`, `email-field.tsx`, `sign-out-form.tsx`); `app/ui/public/styles.ts` holds the styles imported by browser entries so the `public/` path itself declares browser reachability.
- `app/data/tables.ts` describes the `users` and `password_credentials` tables with `remix/data-table`; password hashes live in their own table, so a row loaded from `users` cannot contain one.
- `app/db.ts` opens SQLite and loads SQL migrations and the seed; `app/middleware/database.ts` puts that connection on each request as `context.db`. `app/data/users.ts` is a data module whose functions take a `Database` argument and use typed queries, a `hasOne` relation, and a transaction for registration. `db/migrations/` and `db/seed.sql` hold the schema and seed data.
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
- **Schema and migrations:** `db/migrations/0001_create_users/{up,down}.sql` creates `users` (unique email) and `password_credentials` (foreign key to `users(id) on delete cascade`). `app/db.ts` applies pending migrations via `db.migrate()` during startup, before the server listens; `data_table_migrations` journals them. To evolve the schema, add a new numbered migration rather than editing an applied one.
- **Seed:** `db/seed.sql` inserts a development-only account (`ada@example.com` / `demo-password`) using idempotent `insert or ignore` statements. Load it with `npm run db:seed` (or `remix db seed`); do not seed a production database.
- **Rate limiting:** `app/middleware/rate-limit.ts` throttles unsafe methods on
  `/login` and `/register`. The Node adapter binds its client address (the
  connection address, or trusted forwarded headers when `TRUST_PROXY=1`) to the
  request with `setClientAddress()`; no request header is read, so a direct
  `router.fetch()` caller cannot choose a bucket with a spoofed header. Expired
  buckets are swept on each request and growth is capped.
- **Database on request context:** `loadDatabase()` installs the shared connection as `context.db`; the auth scheme and actions read it from context instead of importing a global store. Tests call `createTestRouter(t)`, which injects a separate migrated `:memory:` database with `t.after(...)` cleanup, so no test touches the development database.
- **Where the auth code lives:** `app/data/users.ts` (user storage and password
  verification), `app/session/index.ts` (signed cookie session plus secret
  validation), `app/actions/login/` and `app/actions/register/` (credentials
  parsing and form pages), `app/actions/controller.tsx` (dashboard gating and
  logout), `app/middleware/rate-limit.ts` (auth endpoint throttling), and
  `app/middleware/csrf.ts` (token and origin checks on unsafe requests).

## Production and deployment considerations

In production the session cookie is issued with the `Secure` attribute, so
browsers only send it over HTTPS; outside production, `PUBLIC_ORIGIN=https://…`
also enables it. Behind a TLS-terminating proxy, set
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
logged and compressible responses (including static files) are negotiated.
Root `public/` files are served with a bounded one-hour `Cache-Control` plus
validators; fingerprinted asset modules carry their own cache policy, and
personalized HTML remains `no-store`.

All ports (`PORT`, `HMR_PORT`, `APP_PORT`, `HMR_PROXY_PORT`) must be integers in
1–65535. Invalid values fail in `readAppConfig()` before the server listens.

Sessions are held in signed cookies and rate-limit counters are held in process
memory, so both are process-local: this setup assumes a single Node process.
If you deploy multiple replicas, browsers can still present their cookie but
server-side state will not be shared between instances. Moving rate limits (and
any server-held session state) to shared storage such as Redis or a database —
or using sticky sessions — is a tracked deployment consideration, not something
this app implements yet.

## CI

`.github/workflows/ci.yml` runs on every pull request, on pushes to `main`, and
on demand. It installs dependencies with `npm ci`, runs `npm run typecheck`,
installs Chromium with `npm run test:install`, then runs the full `npm test`
suite (server, browser, and E2E tests). The Playwright browser cache is reused
between runs (keyed on `package-lock.json`), though the apt dependencies are
still installed each time. The job reports as the **Typecheck and test** check,
and no `SESSION_SECRET` is needed because tests force `NODE_ENV=test`.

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
npm run typecheck
npm run db:migrate
npm run db:status
npm run db:seed
npx remix assets
```

The `db:*` scripts are development commands: they use the `remix.json` SQLite
adapter, which reads `USERS_DB_PATH` (default `db/users.sqlite`). Tests never
call them — `createTestRouter(t)` builds its own migrated `:memory:` database,
which is why `app/db.ts` also defaults to `:memory:` under `NODE_ENV=test`.

Use `npm run hmr` for live server and browser updates; `npm run dev` only watches and restarts the server. `npm run start` runs in production mode without a separate build step. `npm test` includes a Chromium browser test, so a fresh checkout needs the browser binary and its OS libraries:
`npm run test:install` (equivalent to `npx playwright install --with-deps chromium`). CI should run that step before `npm test`; it is deliberately not a `postinstall` hook.
