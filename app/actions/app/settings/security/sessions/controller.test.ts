import * as assert from "remix/assert";
import { createSession } from "remix/session";
import { describe, it } from "remix/test";

import {
  get,
  hasSessionCookie,
  loadForm,
  post,
  setup,
  signIn,
  signUp,
  type TestRouter,
} from "../../../../../../test/utils.ts";
import { createOrganizationWithOwner } from "../../../../../data/organizations.ts";
import { listSessionsForUser } from "../../../../../data/sessions.ts";
import { sessions } from "../../../../../data/tables.ts";
import { routes } from "../../../../../routes.ts";
import { createHybridSessionStorage } from "../../../../../session/storage.ts";

const password = "correct-horse-battery-staple";

function securityHref(organizationId: string) {
  return routes.app.settings.security.sessions.index.href({ organizationId });
}

function dashboardHref(organizationId: string) {
  return routes.app.dashboard.index.href({ organizationId });
}

async function revokeOthers(
  router: TestRouter,
  organizationId: string,
  cookie: string,
) {
  let form = await loadForm(router, securityHref(organizationId), cookie);
  return post(
    router,
    routes.app.settings.security.sessions.revokeOtherSessions.href({
      organizationId,
    }),
    { _csrf: form.token },
    form.cookie,
  );
}

describe("session tracking", () => {
  it("does not create a database row for an anonymous form page", async (t) => {
    let router = await setup(t);

    let response = await get(router, routes.login.index.href());

    assert.equal(response.status, 200);
    assert.ok(hasSessionCookie(response), "the CSRF token needs a cookie");
    assert.equal((await router.database.query(sessions).all()).length, 0);
  });

  it("creates exactly one row when an account is created", async (t) => {
    let router = await setup(t);

    let account = await signUp(router, "ada@example.com");
    let rows = await listSessionsForUser(router.database, account.userId);

    assert.equal(rows.length, 1);
    assert.equal(rows[0].user_id, account.userId);
    assert.ok(rows[0].expires_at > rows[0].created_at);
  });
});

describe("security settings", () => {
  it("lists the current session and marks it as this device", async (t) => {
    let router = await setup(t);
    let account = await signUp(router, "ada@example.com");

    let response = await get(
      router,
      securityHref(account.organizationId),
      account.cookie,
    );
    let html = await response.text();

    assert.equal(response.status, 200);
    assert.match(html, /Active sessions/);
    assert.match(html, /This device/);
    assert.match(html, /Sign out everywhere/);
  });

  it("signs out other devices and keeps the current one", async (t) => {
    let router = await setup(t);
    let account = await signUp(router, "ada@example.com");
    let otherCookie = await signIn(router, "ada@example.com", password);

    let before = await listSessionsForUser(router.database, account.userId);
    assert.equal(before.length, 2);

    let response = await revokeOthers(
      router,
      account.organizationId,
      account.cookie,
    );
    assert.equal(response.status, 303);

    let after = await listSessionsForUser(router.database, account.userId);
    assert.equal(after.length, 1);

    let revoked = await get(
      router,
      dashboardHref(account.organizationId),
      otherCookie,
    );
    assert.equal(revoked.status, 303);
    assert.equal(revoked.headers.get("Location"), routes.login.index.href());

    let current = await get(
      router,
      securityHref(account.organizationId),
      account.cookie,
    );
    assert.equal(current.status, 200);
  });

  it("revokes one session chosen from the list", async (t) => {
    let router = await setup(t);
    let account = await signUp(router, "ada@example.com");
    await new Promise((resolve) => setTimeout(resolve, 5));
    let otherCookie = await signIn(router, "ada@example.com", password);

    let rows = await listSessionsForUser(router.database, account.userId);
    assert.equal(rows.length, 2);
    // The row touched most recently belongs to the second sign-in.
    let target = rows[0];
    assert.equal(target.user_id, account.userId);

    let form = await loadForm(
      router,
      securityHref(account.organizationId),
      account.cookie,
    );
    let response = await post(
      router,
      routes.app.settings.security.sessions.revokeSession.href({
        organizationId: account.organizationId,
        sessionId: target.id,
      }),
      { _csrf: form.token },
      form.cookie,
    );
    assert.equal(response.status, 303);

    let revoked = await get(
      router,
      dashboardHref(account.organizationId),
      otherCookie,
    );
    assert.equal(revoked.status, 303);

    let remaining = await listSessionsForUser(router.database, account.userId);
    assert.equal(remaining.length, 1);
    assert.notEqual(remaining[0].id, target.id);
  });

  it("cannot revoke another user's session", async (t) => {
    let router = await setup(t);
    let ada = await signUp(router, "ada@example.com");
    let grace = await signUp(router, "grace@example.com");

    let graceRows = await listSessionsForUser(router.database, grace.userId);
    assert.equal(graceRows.length, 1);

    let form = await loadForm(
      router,
      securityHref(ada.organizationId),
      ada.cookie,
    );
    let response = await post(
      router,
      routes.app.settings.security.sessions.revokeSession.href({
        organizationId: ada.organizationId,
        sessionId: graceRows[0].id,
      }),
      { _csrf: form.token },
      form.cookie,
    );
    assert.equal(response.status, 303);

    let stillSignedIn = await get(
      router,
      dashboardHref(grace.organizationId),
      grace.cookie,
    );
    assert.equal(stillSignedIn.status, 200);
    assert.equal(
      (await listSessionsForUser(router.database, grace.userId)).length,
      1,
    );
  });

  it("signs out everywhere and ends the current session too", async (t) => {
    let router = await setup(t);
    let account = await signUp(router, "ada@example.com");
    let otherCookie = await signIn(router, "ada@example.com", password);

    let form = await loadForm(
      router,
      securityHref(account.organizationId),
      account.cookie,
    );
    let response = await post(
      router,
      routes.app.settings.security.sessions.revokeAllSessions.href({
        organizationId: account.organizationId,
      }),
      { _csrf: form.token },
      form.cookie,
    );
    assert.equal(response.status, 303);
    assert.equal(response.headers.get("Location"), routes.home.href());

    assert.equal(
      (await listSessionsForUser(router.database, account.userId)).length,
      0,
    );

    for (let cookie of [account.cookie, otherCookie]) {
      let gated = await get(
        router,
        dashboardHref(account.organizationId),
        cookie,
      );
      assert.equal(gated.status, 303);
      assert.equal(gated.headers.get("Location"), routes.login.index.href());
    }
  });

  it("rejects revoke requests without a CSRF token", async (t) => {
    let router = await setup(t);
    let account = await signUp(router, "ada@example.com");

    let response = await post(
      router,
      routes.app.settings.security.sessions.revokeOtherSessions.href({
        organizationId: account.organizationId,
      }),
      {},
      account.cookie,
    );

    assert.equal(response.status, 403);
    assert.equal(
      (await listSessionsForUser(router.database, account.userId)).length,
      1,
    );
  });

  it("keeps the same row when the organization changes", async (t) => {
    let router = await setup(t);
    let account = await signUp(router, "ada@example.com");
    let [before] = await listSessionsForUser(router.database, account.userId);

    let second = await createOrganizationWithOwner(router.database, {
      name: "Second workspace",
      ownerId: account.userId,
    });
    let form = await loadForm(
      router,
      routes.app.dashboard.index.href({
        organizationId: account.organizationId,
      }),
      account.cookie,
    );
    let response = await post(
      router,
      routes.app.organizations.switch.href(),
      { _csrf: form.token, organizationId: second.id },
      form.cookie,
    );
    assert.equal(response.status, 303);

    // Switching organizations grants no new permissions, so the session is not
    // rotated: the sign-in time and the id stay put.
    let after = await listSessionsForUser(router.database, account.userId);
    assert.equal(after.length, 1);
    assert.equal(after[0].id, before.id);
    assert.equal(after[0].created_at, before.created_at);

    let dashboard = await get(router, dashboardHref(second.id), account.cookie);
    assert.equal(dashboard.status, 200);
  });

  it("refuses to revoke the current session from the list", async (t) => {
    let router = await setup(t);
    let account = await signUp(router, "ada@example.com");
    let [current] = await listSessionsForUser(router.database, account.userId);
    let form = await loadForm(
      router,
      securityHref(account.organizationId),
      account.cookie,
    );

    let response = await post(
      router,
      routes.app.settings.security.sessions.revokeSession.href({
        organizationId: account.organizationId,
        sessionId: current.id,
      }),
      { _csrf: form.token },
      form.cookie,
    );
    assert.equal(response.status, 303);
    assert.equal(
      (await listSessionsForUser(router.database, account.userId)).length,
      1,
    );

    let page = await get(
      router,
      securityHref(account.organizationId),
      form.cookie,
    );
    assert.match(
      await page.text(),
      /Use Sign out to end this browser's session\./,
    );
  });

  it("reports an unknown session without changing anything", async (t) => {
    let router = await setup(t);
    let account = await signUp(router, "ada@example.com");
    let form = await loadForm(
      router,
      securityHref(account.organizationId),
      account.cookie,
    );

    let response = await post(
      router,
      routes.app.settings.security.sessions.revokeSession.href({
        organizationId: account.organizationId,
        sessionId: "00000000-0000-4000-8000-000000000000",
      }),
      { _csrf: form.token },
      form.cookie,
    );
    assert.equal(response.status, 303);
    assert.equal(
      (await listSessionsForUser(router.database, account.userId)).length,
      1,
    );

    let page = await get(
      router,
      securityHref(account.organizationId),
      form.cookie,
    );
    assert.match(await page.text(), /That session is already gone\./);
  });

  it("does not list expired sessions", async (t) => {
    let router = await setup(t);
    let account = await signUp(router, "ada@example.com");

    let expired = createSession();
    expired.set("auth", { userId: account.userId });
    let store = createHybridSessionStorage(router.database, {
      now: () => new Date(Date.now() - 10 * 60_000),
      ttlMs: 60_000,
    });
    assert.ok(await store.save(expired));

    let response = await get(
      router,
      securityHref(account.organizationId),
      account.cookie,
    );
    let html = await response.text();
    assert.equal(response.status, 200);
    assert.ok(!html.includes(expired.id), "expired session must not be listed");
    assert.equal(
      (await listSessionsForUser(router.database, account.userId)).length,
      1,
    );
  });

  it("updates and slides on a read-only request", async (t) => {
    // Touches are throttled in production; drop the interval so this request
    // is guaranteed to exercise the refresh path.
    let router = await setup(t, { sessionActivity: { touchIntervalMs: 0 } });
    let account = await signUp(router, "ada@example.com");
    let [before] = await listSessionsForUser(router.database, account.userId);

    await new Promise((resolve) => setTimeout(resolve, 5));

    let page = await get(
      router,
      securityHref(account.organizationId),
      account.cookie,
    );
    assert.equal(page.status, 200);

    let [after] = await listSessionsForUser(router.database, account.userId);
    assert.ok(after.last_seen_at > before.last_seen_at);
    assert.ok(after.expires_at > before.expires_at);
  });
});
