# Remix Playground Agent Guide

Local email/password auth app scaffolded with `remix new`. The notes below cover what you can't infer from `package.json` or the directory tree.

## Conventions

- Load the `remix` skill for the Remix mental model and for finding guides/API READMEs through `node_modules/remix/INDEX.md`. Load `modern-web-guidance` first for anything involving HTML, CSS, or client-side JS — web APIs and best practices change fast.
- `npm run hmr` gives live server and browser updates; `npm run dev` only restarts the server. Run `npm run test:install` once on a fresh checkout before the test commands; `npm test` runs the fast (server and browser) and e2e suites, and typechecking stays a separate step (`npm run typecheck`).
- Top-level route actions live in `app/actions/controller.tsx`; each nested route map gets its own colocated `<route-key>/controller.tsx` with its page and schema, mirroring the `routes.app` tree under `app/actions/app/` (including the `clients` resource). Exception: `organizations/` has no page — switching and creating live in the sidebar switcher — so it owns only the switch POST, with `new/` for the create drawer. The `settings/security/` and `settings/organization/` sub-pages share `settings-section-layout.tsx`/`settings-sub-nav.tsx`; `sessions/` and `profile/` are live, `password/` and `preferences/` are placeholders.
- Colocated `public/` directories mark browser-reachable source — keep secrets and trusted server logic out of them. Browser-hydrated components are wrapped in `clientEntry(import.meta.url, Component)`; props passed from server rendering must be JSON-serializable.
- In client entries, register events with `mix={on(...)}` and pass the handler `signal` (or `handle.signal`) to async and DOM work so it aborts on re-entry or unmount; use `handle.queueTask()` for post-commit work.
- `app/data/tables.ts` keeps password hashes out of the public user row; preserve that boundary.
- Tests share `test/router.ts` (isolated in-memory SQLite and session storage) and `test/utils.ts` (request helpers) — never point a test at the development database.
- Run `bun fmt --ignore-pattern ".agents/**"` before committing to format changed files.

Accounts are local-only (SQLite plus signed cookies): anonymous state stays in the signed session cookie, and once signed in the session moves into the `sessions` table (`app/session/storage.ts`) so it can be listed and revoked. README.md covers `SESSION_SECRET`/`USERS_DB_PATH` setup and the production HTTPS/Secure-cookie and multi-replica limitations.
