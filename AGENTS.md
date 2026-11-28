# Remix Playground Agent Guide

This app was scaffolded with `remix new` and now provides local email/password
authentication. Use these conventions when continuing to build it out.

## Commands

```sh
npm i
npm run test:install
npm run dev
npm run hmr
npm run start
npm test
npm run typecheck
```

Use `npm run hmr` for live server and browser updates; `npm run dev` only watches and restarts the server. `npm run start` runs in production mode without a separate build step. `npm test` includes a Chromium browser test; on a fresh checkout run `npm run test:install` first to download the browser binary.

## Building Features

Refer to ./.agents/skills/remix/SKILL.md for the Remix mental model and how to find guides and API READMEs through `node_modules/remix/INDEX.md`.

## App Layout

- `app/routes.ts` defines the shared route contract (home, login, register, dashboard, logout, assets) used by server and browser modules for type-safe hrefs
- `app/router.ts` wires routes to controllers and installs the standard Remix middleware and component renderer used by actions
- Put top-level route actions in `app/actions/controller.tsx` (home, dashboard, logout, assets); add `app/actions/<route-key>/controller.tsx` for nested route maps — see `app/actions/login/` and `app/actions/register/`, which also hold their form pages and schemas. `app/actions/controller.test.ts` is the root controller's router smoke test
- `app/actions/home-page.tsx`, `app/actions/dashboard-page.tsx`, and `app/actions/document.tsx` render the route-owned UI; `app/actions/login/page.tsx` and `app/actions/register/page.tsx` render the auth forms
- `app/actions/public/` contains the browser runtime entry (`entry.ts`) and the interactive client entries (`PasswordField`, `FocusError`, `FocusNotice`)
- `app/data/tables.ts` defines the `users` and `password_credentials` tables with `remix/data-table` (password hashes are never in the public user row); `app/db.ts` opens SQLite and loads migrations/seed; `db/migrations/` and `db/seed.sql` are the schema and seed sources; `remix.json` configures the `remix db` CLI
- `app/data/users.ts` is the user store built on `remix/data-table` queries, relations, and transactions; `app/session/index.ts` owns the signed cookie session and validates the session secret at startup; `app/config.ts` reads startup configuration (`TRUST_PROXY`, `PUBLIC_ORIGIN`)
- `app/middleware/database.ts` puts the SQLite connection on request context as `context.db`; `app/middleware/rate-limit.ts` throttles the auth endpoints; `app/middleware/csrf.ts` validates tokens and origins on unsafe requests
- `app/ui/` holds shared UI components and styles (`shell.tsx`, `styles.ts`, `email-field.tsx`, `sign-out-form.tsx`)
- `test/database.ts` creates a migrated in-memory database per test; `test/router.ts` builds a test router with isolated session storage and database; `test/utils.ts` holds shared request helpers; `test/e2e/` holds Playwright user journeys split by flow (login, register)
- `app/assets.ts` owns the server-side asset pipeline used by the asset route and render middleware
- Root `public/` contains static files served unchanged from the app root

Accounts are local-only (SQLite plus signed cookies). See the "Auth and data" section of README.md for `SESSION_SECRET` and `USERS_DB_PATH` setup, and "Production and deployment considerations" for the HTTPS/Secure-cookie requirement and the multi-replica storage limitation.
