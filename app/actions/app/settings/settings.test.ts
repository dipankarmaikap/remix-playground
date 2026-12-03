import * as assert from "remix/assert";
import { describe, it, type TestContext } from "remix/test";

import { createTestRouter } from "../../../../test/router.ts";
import {
  get,
  loadForm,
  post,
  readCookie,
  registerAccount,
  type TestRouter,
} from "../../../../test/utils.ts";
import { addMember } from "../../../data/memberships.ts";
import { findOrganizationsForUser } from "../../../data/organizations.ts";
import { findUserByEmail } from "../../../data/users.ts";
import { routes } from "../../../routes.ts";

async function setup(t: TestContext): Promise<TestRouter> {
  let router = await createTestRouter(t);
  t.after(() => router.rateLimiter.reset());
  return router;
}

async function signUp(
  router: TestRouter,
  email: string,
  name = "Owner",
): Promise<{ cookie: string; organizationId: string; userId: string }> {
  let cookie = await registerAccount(router, {
    name,
    email,
    password: "correct-horse-battery-staple",
  });
  let user = await findUserByEmail(router.database, email);
  assert.ok(user);
  let organizations = await findOrganizationsForUser(router.database, user.id);
  return { cookie, organizationId: organizations[0].id, userId: user.id };
}

describe("settings routes", () => {
  it("updates profile name and persists it", async (t) => {
    let router = await setup(t);
    let { cookie, organizationId } = await signUp(router, "ada@example.com");
    let form = await loadForm(
      router,
      routes.app.settings.profile.index.href({ organizationId }),
      cookie,
    );

    let response = await post(
      router,
      routes.app.settings.profile.action.href({ organizationId }),
      { _csrf: form.token, name: "Ada Byron" },
      cookie,
    );
    assert.equal(response.status, 303);
    assert.equal(
      response.headers.get("Location"),
      routes.app.settings.profile.index.href({ organizationId }),
    );

    let page = await get(
      router,
      routes.app.settings.profile.index.href({ organizationId }),
      readCookie(response),
    );
    let html = await page.text();
    assert.equal(page.status, 200);
    assert.match(html, /Ada Byron/);
    assert.match(html, /Profile saved\./);
  });

  it("shows Profile and Members tabs but not Organization for a plain member", async (t) => {
    let router = await setup(t);
    let { organizationId } = await signUp(router, "owner@example.com");
    let member = await signUp(router, "member@example.com", "Member");
    assert.ok(
      await addMember(router.database, {
        userId: member.userId,
        organizationId,
        role: "member",
      }),
    );

    let switchForm = await loadForm(
      router,
      routes.app.organizations.index.href(),
      member.cookie,
    );
    let switched = await post(
      router,
      routes.app.organizations.switch.href(),
      { _csrf: switchForm.token, organizationId },
      member.cookie,
    );
    let memberCookie = readCookie(switched);

    let response = await get(
      router,
      routes.app.settings.profile.index.href({ organizationId }),
      memberCookie,
    );
    let html = await response.text();
    assert.equal(response.status, 200);
    assert.match(html, /aria-label="Settings"/);
    assert.match(html, />Profile<\/a>/);
    assert.match(html, />Members<\/a>/);
    assert.doesNotMatch(html, />Organization<\/a>/);

    let orgSettings = await get(
      router,
      routes.app.settings.organization.index.href({ organizationId }),
      memberCookie,
    );
    assert.equal(orgSettings.status, 303);
    assert.equal(
      orgSettings.headers.get("Location"),
      routes.app.dashboard.index.href({ organizationId }),
    );
  });

  it("shows the Organization tab for owner/admin", async (t) => {
    let router = await setup(t);
    let { cookie, organizationId } = await signUp(router, "owner@example.com");

    let ownerPage = await get(
      router,
      routes.app.settings.profile.index.href({ organizationId }),
      cookie,
    );
    assert.match(await ownerPage.text(), />Organization<\/a>/);

    let admin = await signUp(router, "admin@example.com", "Admin");
    assert.ok(
      await addMember(router.database, {
        userId: admin.userId,
        organizationId,
        role: "admin",
      }),
    );
    let switchForm = await loadForm(
      router,
      routes.app.organizations.index.href(),
      admin.cookie,
    );
    let switched = await post(
      router,
      routes.app.organizations.switch.href(),
      { _csrf: switchForm.token, organizationId },
      admin.cookie,
    );
    let adminPage = await get(
      router,
      routes.app.settings.profile.index.href({ organizationId }),
      readCookie(switched),
    );
    assert.match(await adminPage.text(), />Organization<\/a>/);
  });
});
