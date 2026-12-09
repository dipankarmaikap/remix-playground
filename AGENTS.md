# Remix Playground Agent Guide

Local email/password auth app scaffolded with `remix new`. The notes below cover what you can't infer from `package.json` or the directory tree.

## Conventions

- Load the `remix` skill for the Remix mental model and for finding guides/API READMEs through `node_modules/remix/INDEX.md`. Load `modern-web-guidance` first for anything involving HTML, CSS, or client-side JS — web APIs and best practices change fast.
- `npm run hmr` gives live server and browser updates; `npm run dev` only restarts the server. Run `npm run test:install` once on a fresh checkout before `npm run test:fast` (server and browser tests) or `npm run test:e2e` (Playwright journeys); `npm test` runs both and drives Chromium. Keep typechecking separate with `npm run typecheck`.
- Top-level route actions live in `app/actions/controller.tsx`; nested route maps get their own `<route-key>/controller.tsx` (see `login/` and `register/`, which also colocate their form pages and schemas). The authenticated area under `app/actions/app/` mirrors the `routes.app` tree, so `dashboard/` and `settings/{profile,security,organization,members}/` each own their controller and page, while `organizations/` owns only its controller (the switch POST, with `new/` for the create drawer) because switching/creating live in the sidebar switcher. `settings/security/` and `settings/organization/` group their sub-pages by folder (`sessions/` and `profile/` are live; `password/` and `preferences/` are placeholder pages) under a shared `layout.tsx` that renders the settings sub-navigation rail from `settings-sub-nav.tsx`.
- Colocated `public/` directories mark browser-reachable source — keep secrets and trusted server logic out of them. Browser-hydrated components are wrapped in `clientEntry(import.meta.url, Component)`; props passed from server rendering must be JSON-serializable.
- In client entries, register events with `mix={on(...)}` and pass the handler `signal` (or `handle.signal`) to async and DOM work so it aborts on re-entry or unmount; use `handle.queueTask()` for post-commit work.
- `app/data/tables.ts` keeps password hashes out of the public user row; preserve that boundary.
- Tests share `test/router.ts` (isolated in-memory SQLite and session storage) and `test/utils.ts` (request helpers). Playwright user journeys live in `test/e2e/`, one file per flow.
- Run `bun fmt --ignore-pattern ".agents/**"` before committing to format changed files.

Accounts are local-only (SQLite plus signed cookies). Anonymous state stays in the signed session cookie; once signed in the session moves into the `sessions` table (`app/session/storage.ts`) so it can be listed and revoked, and `app/middleware/session-activity.ts` refreshes and prunes those rows. README.md covers `SESSION_SECRET`/`USERS_DB_PATH` setup and the production HTTPS/Secure-cookie and multi-replica limitations.
