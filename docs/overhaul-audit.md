# Codebase overhaul audit — Remix Playground

Date: 2026-12-07. Scope: entire repo (app, data, middleware, UI, CSS, tests, CI).
Method: five read-only research passes (architecture, Remix 3 docs alignment, HTML/CSS + modern web, test value, data layer/tables), synthesized here. Claims marked **(verified)** were spot-checked against source after the passes.

## Verdict

The app is in better shape than a typical playground: it is genuinely idiomatically Remix 3, the authorization and data invariants are enforced in the right layer, the table markup is semantic, and most tests are high-value. The real debt is **duplication** (drawer/form chrome, settings flows, test setup), **missing framework safety nets** (no 404/error boundary, no CSP), a handful of **a11y/forms gaps** (error focus, dialog scroll containment, no pending-submit state), and **unbounded list queries**.

This is an alignment/polish overhaul, not a rewrite.

## Do not change (already idiomatic)

- Route-as-contract (`app/routes.ts`) + controller composition (`app/router.ts`, `app/actions/**`).
- Middleware order and use of `compression`/`staticFiles`/`formData`/`session`/`auth`/`render` (`app/router.ts:64-113`).
- `completeAuth()` before writing auth on login/register/invite-accept/org-switch. Session rotation is limited by cookie-backed sessions (the old cookie cannot be deleted server-side).
- Domain auth wrappers over `requireAuth` (`app/middleware/authorization.ts`).
- Transactional invariants: user + credential + personal org, last-owner protection, invite supersede/accept.
- Password hash boundary (`app/data/tables.ts`, `app/data/users.ts`).
- Router-boundary tests with per-test in-memory DB/session (`test/router.ts`, `test/database.ts`).
- Native `<dialog>` drawer, skip link, semantic members table with container-query responsive layout.

## Priority matrix

### P0 — cheap, high value

| Change                                                                                               | Why                                                                                | Effort | Where                                                               |
| ---------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- | ------ | ------------------------------------------------------------------- |
| Trigger `FocusError` when only `formError` exists                                                    | Currently only `issues?.length` mounts it, so a generic error never receives focus | S      | `settings/profile/page.tsx:93`, `settings/organization/page.tsx:96` |
| Delete `test/e2e/register.test.e2e.ts`; trim register/login/dashboard e2e duplication                | Fully covered by route tests; only browser-JS cases earn their runtime             | S      | `test/e2e/*`                                                        |
| Add route tests: member/admin POST org update/delete; CSRF missing on representative sensitive POSTs | Authz + CSRF wiring is only tested indirectly                                      | M      | `app/actions/app/organizations/controller.test.ts`                  |
| Test invite accept when the organization was deleted / inviter missing                               | Untested branch                                                                    | S      | `invitations/controller.test.ts`, `data/invitations.test.ts`        |
| Map re-invite unique-constraint race to a clean result                                               | Concurrent invites can 500                                                         | S      | `app/data/invitations.ts:49-70`                                     |
| App-owned 404 + uncaught-error path                                                                  | Framework default is unowned today; docs recommend explicit handling               | M      | `app/router.ts`, `app/actions/`                                     |
| Drawer: `dialog::backdrop`/`overscroll-behavior`, deliberate `closedby`, extract close icon + footer | Guide-mandated scroll containment; 3 copy-pasted blocks                            | M      | `app/ui/public/drawer.tsx`, three drawers                           |
| Reuse `Notice`/`FormError` in login/register pages                                                   | Hand-rolled duplicate markup with different a11y behavior                          | S      | `login/page.tsx:55-85`, `register/page.tsx:55-67`                   |
| Single hover/active token for controls                                                               | Same `color-mix` hover repeated in ~7 files                                        | S      | `app/ui/public/styles.ts`, menu/select/drawer/shell                 |

### P1 — structural, worth doing

| Change                                                                                                                      | Why                                                    | Effort |
| --------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------ | ------ |
| Consolidate settings profile/organization into one name-edit flow                                                           | Two near-parallel controller+page+schema triples       | M      |
| Extract shared route-test `setup`/`signUp`/`signInWithOrg` into `test/utils.ts`                                             | Reimplemented in 5 test files                          | S      |
| Adopt `remix/middleware/csp` + nonce for document import map/scripts                                                        | No CSP today while shipping inline import maps/scripts | M      |
| Narrow data passed to views (`token_hash` in `Invitation[]` page props, `shellProps` passing full `AuthIdentity` as `user`) | Unnecessary data surface                               | S      |
| Add pending-invitation index and list limits/pagination                                                                     | List query scans; all three list helpers are unbounded | M      |
| Submit pending/disabled state on forms and drawers                                                                          | Double-submit risk, no feedback                        | M      |
| Modern CSS pass: `light-dark()`/`color-scheme`, logical properties, `text-wrap`, token-driven variants                      | Theme is hard-forced light; repeated physical props    | M      |
| Add `remix doctor` to CI                                                                                                    | Cheap structural check the CLI documents               | S      |
| Split `npm test` into fast (unit/route/browser) vs e2e                                                                      | E2E dominates feedback time                            | S      |

### P2 — optional / only if the app grows

- `remix/middleware/async-context` and one consistent context-access style (`context.db` vs `context.get(databaseContext)`).
- Frames/pending/optimistic UI for settings and member mutations (optional for a playground).
- Sortable members table (`aria-sort`, header buttons) — only if sorting is a real requirement.
- Confirm-before-remove for members (org delete already confirms).
- Pagination UI (data-layer limits are the prerequisite).
- Self-host/subset the Inter font; `display=swap` is already present **(verified)**.
- Dark mode as a user-facing feature (depends on the token pass).
- Replace hand-rolled `NO_STORE` with `remix/headers` helpers.

## Findings by area

### 1. Architecture (survey)

- ~11k lines of app TS/TSX: actions ~6.1k, data ~1.5k, ui ~2.1k, middleware ~0.5k. 11 controllers, 26 handlers, 5 tables, 3 migrations, 26 test files (123 tests).
- Clean layout: auth routes colocate controller/page/schema; authenticated tree mirrors `routes.app`; browser code lives under `public/`; shared primitives in `app/ui`.
- Middleware chain is ordered sensibly (logger → compression → static → db → rate limit → formData → session → auth → csrf → render); rate limiting is intentionally limited to `/login` and `/register`.
- Duplication: settings profile/org are parallel flows; guard arrays + `303 + NO_STORE + flash` redirects repeat in every controller; CSRF hidden input + issue/field rendering repeats in every page/drawer.
- Invite drawer copy says "They'll receive an email" though no email is ever sent.

### 2. Remix 3 alignment

Correctly used: typed routes/hrefs, `createController` + `router.map`, documented middleware set and order, session auth scheme + `completeAuth`, asset server/HMR, router-boundary tests.

Gaps:

- **404/error:** no catch-all UI route and no `onError` on render, so framework-default failure output is unowned.
- **CSP:** none, despite inline import maps, module preloads and third-party font origins.
- **CSRF:** custom wrapper skips `csrf()` on safe methods and generates tokens during GET render. It is deliberate (avoids guest cookies) but is a divergence from the documented middleware lifecycle and should be either documented as a supported pattern or replaced with `csrf()`/`cop()`.
- **Context access:** `context.db` property vs `context.get(databaseContext)` used inconsistently.
- **Pending/optimistic UI:** absent; all mutations are POST/redirect.
- **CI:** `remix doctor` not run.

### 3. HTML/CSS

- Centralized token tree + shared style primitives is a good base; no `!important`, no specificity hacks, no per-route stylesheet sprawl.
- Duplication clusters: hover mix (~7 sites), drawer form column (3), close-icon SVG+button (3), drawer footer (3), notice/form-error markup (login/register), control min-size `2.75rem` vs `control["12"]` split, locally defined visually-hidden utility.
- Dead/odd: `fieldsetStyle`/`legendStyle` unused; `radioStyle` applied to a checkbox; breakpoint overlap at `30rem` (`maxSm` and `sm` both include the boundary).
- Physical properties where logical ones fit; hardcoded rem/px values in shell/drawer/select; one inline style in `sign-out-form.tsx`.
- A11y: skip link, landmarks, native dialog, menu/select keyboard support, table caption/scope/scroll region are all good. Missing: dialog backdrop scroll containment + `closedby`, error focus on generic form errors, no confirmation for destructive member removal, no submit pending state.
- Perf: global hydration of `OrganizationSwitcher` on every authenticated page; two-query identity resolution per authenticated request.

### 4. Tests

123 tests / 26 files; the data, RBAC, CSRF, rate-limit and session suites are high value.

- Redundant: `e2e/register` (route-covered), `e2e/login` happy path, `e2e/dashboard` nav/sign-out. Keep only browser-JS coverage (password toggle, drawer/menu behavior, one journey smoke).
- Missing: forbidden POSTs on org settings, CSRF on sensitive mutations, invite-accept with deleted org, POST under a URL org different from the active cookie, register throttling, logout cookie clearing across org routes.
- Infrastructure is strong (in-memory DB per test, real router, session cookie helpers); the gaps are shared helpers and e2e flakiness via `waitForFunction`/`networkidle` and a DOM hack to force an invalid role.
- No split between fast and e2e test runs.

### 5. Data layer and tables

- Schema/migrations/hook style matches `remix/data-table` guidance; transactions cover the real invariants; SQL is parameterized; raw SQL is confined to atomic last-owner/role guards.
- Indexes mostly match query shapes; missing a supporting index for pending-invitation listing; `invitations.invited_by` unindexed.
- Lists are unbounded (`listMembers`, `listPendingInvitations`, `findOrganizationsForUser`).
- Redundant reads: `switch` rechecks membership already loaded with identity; member role/remove pre-read then re-check atomically; invitation accept double-reads by design.
- `deleteOrganization` + personal-org repair is not atomic.
- Table rendering: one real `<table>` (members) with caption/scope/sticky/container queries — good. Organizations and invitations are lists, which is correct. No sorting affordance; long nowrap values have no truncation/reveal pattern.
- Data surface: pending invitations reach the page as full `Invitation` rows (type includes `token_hash`, unused in markup); `shellProps` passes the full `AuthIdentity` as `user`.

## Corrections to subagent claims (verified)

- `db/users.sqlite` is **not tracked**; it is ignored by `.gitignore` (`db/*.sqlite`). Not repo hygiene debt.
- `countOwners()` **is used** by the members controller; not dead code.
- Google Fonts link **already includes `display=swap`**.
- Comments are predominantly rationale (auth boundary, raw-SQL justification, session rotation). There is no worthwhile "delete self-explanatory comments" pass; only a couple of descriptive one-liners could go, which is not worth the churn.
- No div-based tables and no comment/violation of AGENTS.md structure conventions were found.

## Implementation status

Done:

- All P0 items: error focus for form-level errors, redundant e2e removal, authz/CSRF/invite/tenant tests, re-invite race handling, owned 404 + error path, drawer consolidation and dialog hardening, `Notice`/`FormError` reuse, hover tokens.
- All P1 items except pagination UI: settings name flow consolidated, shared test helpers, CSP with nonces (including the dev HMR event origin), narrowed `PublicUser`/pending-invitation projections, pending-invite + `invited_by` indexes plus bounded lists with visible cap notes, submit-pending guard (`FormPending`), CSS hygiene/logical props/`text-wrap`/`clamp()`, `remix doctor` in CI, fast/e2e split.
- Selected P2: `async-context` middleware, typed `Cache-Control` helper.
- Added a regression test for the owned 404 page + nonce CSP.

Deliberately skipped (optional/cost outweighs value for this app): pagination UI (lists are capped), frames/optimistic UI, sortable members table, dark mode, self-hosted fonts, broad controller redirect-helper extraction.

Deferred/notes: re-invite retry handles one concurrent writer; top-level data transactions are serialized per database to avoid overlapping SQLite transactions; `token_hash` is no longer passed to views. Signed-cookie sessions clear the browser cookie on logout but cannot revoke a captured cookie until it expires. The members and invitation lists are capped and show a note when truncated; users in more than 100 organizations cannot reach organizations beyond that limit.

## Suggested sequence

1. **Phase 1 (S, ~1 day):** error focus fix, delete/trim redundant e2e, drawer close/footer extraction + dialog scroll containment, reuse Notice/FormError, hover token, shared test helpers.
2. **Phase 2 (M, ~2-3 days):** missing authz/CSRF/invite tests, re-invite race handling, 404/error route, CSP, data-surface narrowing, pending-invite index + limits.
3. **Phase 3 (M/L, as needed):** settings flow consolidation, pending-submit UX, modern CSS/dark-mode pass, `remix doctor` in CI, fast/slow test split, optional frames/optimistic UI and sortable table.
