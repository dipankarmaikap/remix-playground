import { randomUUID } from "node:crypto";
import * as assert from "remix/assert";
import { describe, it } from "remix/test";

import {
  get,
  loadForm,
  post,
  readCookie,
  setup,
  signUp,
} from "../../../../test/utils.ts";
import { addMember } from "../../../data/memberships.ts";
import { users } from "../../../data/tables.ts";
import { routes } from "../../../routes.ts";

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
      routes.app.dashboard.index.href({ organizationId }),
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
      routes.app.settings.organization.profile.index.href({ organizationId }),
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
      routes.app.dashboard.index.href({ organizationId }),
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

  it("blocks member from org settings mutations and admin from org deletion", async (t) => {
    let router = await setup(t);
    let { cookie: ownerCookie, organizationId } = await signUp(
      router,
      "owner@example.com",
    );

    let member = await signUp(router, "member@example.com", "Member");
    assert.ok(
      await addMember(router.database, {
        userId: member.userId,
        organizationId,
        role: "member",
      }),
    );
    let memberSwitch = await loadForm(
      router,
      routes.app.dashboard.index.href({ organizationId }),
      member.cookie,
    );
    let memberSwitched = await post(
      router,
      routes.app.organizations.switch.href(),
      { _csrf: memberSwitch.token, organizationId },
      member.cookie,
    );
    let memberCookie = readCookie(memberSwitched);

    let memberUpdateForm = await loadForm(
      router,
      routes.app.settings.profile.index.href({ organizationId }),
      memberCookie,
    );
    let memberUpdate = await post(
      router,
      routes.app.settings.organization.profile.action.href({ organizationId }),
      { _csrf: memberUpdateForm.token, name: "Hijacked" },
      memberCookie,
    );
    assert.equal(memberUpdate.status, 303);
    assert.equal(
      memberUpdate.headers.get("Location"),
      routes.app.dashboard.index.href({ organizationId }),
    );

    let memberDestroyForm = await loadForm(
      router,
      routes.app.settings.profile.index.href({ organizationId }),
      memberCookie,
    );
    let memberDestroy = await post(
      router,
      routes.app.settings.organization.profile.destroy.href({ organizationId }),
      { _csrf: memberDestroyForm.token, confirm: "yes" },
      memberCookie,
    );
    assert.equal(memberDestroy.status, 303);
    assert.equal(
      memberDestroy.headers.get("Location"),
      routes.app.dashboard.index.href({ organizationId }),
    );

    let admin = await signUp(router, "admin@example.com", "Admin");
    assert.ok(
      await addMember(router.database, {
        userId: admin.userId,
        organizationId,
        role: "admin",
      }),
    );
    let adminSwitch = await loadForm(
      router,
      routes.app.dashboard.index.href({ organizationId }),
      admin.cookie,
    );
    let adminSwitched = await post(
      router,
      routes.app.organizations.switch.href(),
      { _csrf: adminSwitch.token, organizationId },
      admin.cookie,
    );
    let adminCookie = readCookie(adminSwitched);

    let adminDestroyForm = await loadForm(
      router,
      routes.app.settings.organization.profile.index.href({ organizationId }),
      adminCookie,
    );
    let adminDestroy = await post(
      router,
      routes.app.settings.organization.profile.destroy.href({ organizationId }),
      { _csrf: adminDestroyForm.token, confirm: "yes" },
      adminCookie,
    );
    assert.equal(adminDestroy.status, 303);
    assert.equal(
      adminDestroy.headers.get("Location"),
      routes.app.dashboard.index.href({ organizationId }),
    );

    // Org name unchanged by unauthorized attempts.
    let orgPage = await get(
      router,
      routes.app.settings.organization.profile.index.href({ organizationId }),
      ownerCookie,
    );
    assert.doesNotMatch(await orgPage.text(), /Hijacked/);
  });

  it("rejects profile update and org destroy when CSRF token is missing or invalid", async (t) => {
    let router = await setup(t);
    let { cookie, organizationId } = await signUp(router, "owner@example.com");

    for (let token of ["", "not-the-token"]) {
      let profile = await post(
        router,
        routes.app.settings.profile.action.href({ organizationId }),
        { _csrf: token, name: "Should Not Save" },
        cookie,
      );
      assert.equal(profile.status, 403);

      let destroy = await post(
        router,
        routes.app.settings.organization.profile.destroy.href({
          organizationId,
        }),
        { _csrf: token, confirm: "yes" },
        cookie,
      );
      assert.equal(destroy.status, 403);
    }
  });

  it("uses the URL organization for a POST without leaking writes across tenants", async (t) => {
    let router = await setup(t);
    let ownerA = await signUp(router, "a@example.com", "A User");
    let ownerB = await signUp(router, "b@example.com", "B User");

    // Owner A is also an admin of org B.
    assert.ok(
      await addMember(router.database, {
        userId: ownerA.userId,
        organizationId: ownerB.organizationId,
        role: "admin",
      }),
    );

    // Make org A active for owner A.
    let switchForm = await loadForm(
      router,
      routes.app.dashboard.index.href({
        organizationId: ownerA.organizationId,
      }),
      ownerA.cookie,
    );
    let switched = await post(
      router,
      routes.app.organizations.switch.href(),
      { _csrf: switchForm.token, organizationId: ownerA.organizationId },
      ownerA.cookie,
    );
    let cookie = readCookie(switched);

    // POST org settings update under org B's URL while active org is A.
    let form = await loadForm(
      router,
      routes.app.settings.organization.profile.index.href({
        organizationId: ownerB.organizationId,
      }),
      cookie,
    );
    let response = await post(
      router,
      routes.app.settings.organization.profile.action.href({
        organizationId: ownerB.organizationId,
      }),
      { _csrf: form.token, name: "Renamed B" },
      cookie,
    );
    assert.equal(response.status, 303);
    assert.equal(
      response.headers.get("Location"),
      routes.app.settings.organization.profile.index.href({
        organizationId: ownerB.organizationId,
      }),
    );

    // Active org remains A.
    let nextCookie = readCookie(response);
    let appIndex = await get(router, routes.app.index.href(), nextCookie);
    assert.equal(appIndex.status, 303);
    assert.equal(
      appIndex.headers.get("Location"),
      routes.app.dashboard.index.href({
        organizationId: ownerA.organizationId,
      }),
    );

    // Org B was renamed; org A was not.
    let orgBPage = await get(
      router,
      routes.app.settings.organization.profile.index.href({
        organizationId: ownerB.organizationId,
      }),
      nextCookie,
    );
    let orgBHtml = await orgBPage.text();
    assert.match(orgBHtml, /Renamed B/);
    assert.match(orgBHtml, /name="name"[^>]*value="Renamed B"/);

    let orgAPage = await get(
      router,
      routes.app.settings.organization.profile.index.href({
        organizationId: ownerA.organizationId,
      }),
      nextCookie,
    );
    let orgAHtml = await orgAPage.text();
    assert.match(orgAHtml, /name="name"[^>]*value="A User&#39;s workspace"/);
    assert.doesNotMatch(orgAHtml, /name="name"[^>]*value="Renamed B"/);
  });

  it("caps the members list and reports the truncation", async (t) => {
    let router = await setup(t);
    let { cookie, organizationId } = await signUp(router, "owner@example.com");

    // The owner plus 200 inserted rows exceeds DEFAULT_MEMBERS_LIMIT (200).
    for (let index = 0; index < 200; index += 1) {
      let userId = randomUUID();
      await router.database.create(users, {
        id: userId,
        name: `Member ${index}`,
        email: `member-${index}@example.com`,
        created_at: new Date(Date.now() + index).toISOString(),
      });
      await addMember(router.database, {
        userId,
        organizationId,
        role: "member",
      });
    }

    let response = await get(
      router,
      routes.app.settings.members.index.href({ organizationId }),
      cookie,
    );
    assert.equal(response.status, 200);
    assert.match(
      await response.text(),
      /Only the first 200 members \(oldest first\) are shown/,
    );
  });
});
