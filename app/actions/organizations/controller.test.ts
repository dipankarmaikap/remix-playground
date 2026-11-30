import * as assert from "remix/assert";
import { describe, it, type TestContext } from "remix/test";

import { createTestRouter } from "../../../test/router.ts";
import {
  get,
  loadForm,
  post,
  readCookie,
  registerAccount,
  type TestRouter,
} from "../../../test/utils.ts";
import { listPendingInvitations } from "../../data/invitations.ts";
import { addMember, findMembership } from "../../data/memberships.ts";
import {
  createOrganizationWithOwner,
  findOrganizationsForUser,
} from "../../data/organizations.ts";
import { findUserByEmail } from "../../data/users.ts";
import { routes } from "../../routes.ts";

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

async function membersForm(
  router: TestRouter,
  organizationId: string,
  cookie: string,
) {
  return loadForm(
    router,
    routes.organizations.members.href({ organizationId }),
    cookie,
  );
}

describe("organization routes", () => {
  it("redirects signed-out visitors to sign in", async (t) => {
    let router = await setup(t);
    let response = await get(router, routes.organizations.index.href());

    assert.equal(response.status, 303);
    assert.equal(response.headers.get("Location"), routes.login.index.href());
  });

  it("lists the personal organization and its owner role", async (t) => {
    let router = await setup(t);
    let { cookie } = await signUp(router, "owner@example.com");

    let response = await get(router, routes.organizations.index.href(), cookie);
    let html = await response.text();

    assert.equal(response.status, 200);
    assert.match(html, /Owner's workspace/);
    assert.match(html, />Owner</);
    assert.match(html, /aria-current="page"/);
    assert.match(html, /name="organizationId"/);
  });

  it("creates an organization and makes it active", async (t) => {
    let router = await setup(t);
    let { cookie } = await signUp(router, "owner@example.com");
    let form = await loadForm(
      router,
      routes.organizations.newIndex.href(),
      cookie,
    );

    let response = await post(
      router,
      routes.organizations.newAction.href(),
      { _csrf: form.token, name: "Compiler Lab" },
      cookie,
    );
    assert.equal(response.status, 303);
    assert.equal(
      response.headers.get("Location"),
      routes.organizations.index.href(),
    );

    let dashboard = await get(
      router,
      routes.dashboard.href(),
      readCookie(response),
    );
    assert.match(await dashboard.text(), /Compiler Lab/);
  });

  it("switches the active organization and rejects orgs the user left", async (t) => {
    let router = await setup(t);
    let { cookie, organizationId, userId } = await signUp(
      router,
      "owner@example.com",
    );
    let second = await createOrganizationWithOwner(router.database, {
      name: "Second Org",
      ownerId: userId,
    });
    let form = await loadForm(
      router,
      routes.organizations.index.href(),
      cookie,
    );

    let response = await post(
      router,
      routes.organizations.switch.href(),
      { _csrf: form.token, organizationId: second.id },
      cookie,
    );
    let switchedCookie = readCookie(response);
    assert.equal(response.status, 303);
    assert.equal(response.headers.get("Location"), routes.dashboard.href());
    assert.match(
      await (await get(router, routes.dashboard.href(), switchedCookie)).text(),
      /Second Org/,
    );

    let switchForm = await loadForm(
      router,
      routes.organizations.index.href(),
      switchedCookie,
    );
    let rejected = await post(
      router,
      routes.organizations.switch.href(),
      { _csrf: switchForm.token, organizationId: "not-a-member" },
      switchedCookie,
    );
    assert.equal(rejected.status, 303);
    assert.equal(
      rejected.headers.get("Location"),
      routes.organizations.index.href(),
    );
    assert.ok(organizationId !== second.id);
  });

  it("creates an invitation link and shows it to the owner", async (t) => {
    let router = await setup(t);
    let { cookie, organizationId } = await signUp(router, "owner@example.com");
    let form = await membersForm(router, organizationId, cookie);

    let response = await post(
      router,
      routes.organizations.invite.href({ organizationId }),
      { _csrf: form.token, email: "invitee@example.com", role: "member" },
      cookie,
    );

    assert.equal(response.status, 303);
    assert.equal(
      response.headers.get("Location"),
      routes.organizations.members.href({ organizationId }),
    );

    let members = await get(
      router,
      routes.organizations.members.href({ organizationId }),
      readCookie(response),
    );
    let html = await members.text();

    assert.equal(members.status, 200);
    assert.match(html, /Invitation link/);
    assert.match(html, /\/invitations\/[0-9a-f]{64}/);
    assert.equal(
      (await listPendingInvitations(router.database, organizationId)).length,
      1,
    );
  });

  it("blocks members from inviting and owners from removing the last owner", async (t) => {
    let router = await setup(t);
    let {
      cookie,
      organizationId,
      userId: ownerId,
    } = await signUp(router, "owner@example.com");
    let member = await signUp(router, "member@example.com", "Member");
    assert.ok(
      await addMember(router.database, {
        userId: member.userId,
        organizationId,
        role: "member",
      }),
    );

    // The member's active org is their own workspace; switch to the owner's
    // organization so their "member" role applies to this request.
    let switchForm = await loadForm(
      router,
      routes.organizations.index.href(),
      member.cookie,
    );
    let switched = await post(
      router,
      routes.organizations.switch.href(),
      { _csrf: switchForm.token, organizationId },
      member.cookie,
    );
    let memberCookie = readCookie(switched);
    let inviteForm = await membersForm(router, organizationId, memberCookie);
    let denied = await post(
      router,
      routes.organizations.invite.href({ organizationId }),
      { _csrf: inviteForm.token, email: "other@example.com", role: "member" },
      memberCookie,
    );
    assert.equal(denied.status, 303);
    assert.equal(denied.headers.get("Location"), routes.dashboard.href());
    assert.match(
      await (
        await get(router, routes.dashboard.href(), readCookie(denied))
      ).text(),
      /You can't invite members\./,
    );
    assert.equal(
      (await listPendingInvitations(router.database, organizationId)).length,
      0,
    );

    let roleForm = await membersForm(router, organizationId, cookie);
    let lastOwner = await post(
      router,
      routes.organizations.memberRole.href({ organizationId, userId: ownerId }),
      { _csrf: roleForm.token, role: "member" },
      cookie,
    );
    assert.equal(lastOwner.status, 303);
    assert.equal(
      (await findMembership(router.database, ownerId, organizationId))?.role,
      "owner",
    );
  });

  it("does not let an admin promote themselves to owner", async (t) => {
    let router = await setup(t);
    let { organizationId } = await signUp(router, "owner@example.com");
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
      routes.organizations.index.href(),
      admin.cookie,
    );
    let switched = await post(
      router,
      routes.organizations.switch.href(),
      { _csrf: switchForm.token, organizationId },
      admin.cookie,
    );
    let adminCookie = readCookie(switched);
    let roleForm = await membersForm(router, organizationId, adminCookie);
    let response = await post(
      router,
      routes.organizations.memberRole.href({
        organizationId,
        userId: admin.userId,
      }),
      { _csrf: roleForm.token, role: "owner" },
      adminCookie,
    );

    assert.equal(response.status, 303);
    assert.equal(
      (await findMembership(router.database, admin.userId, organizationId))
        ?.role,
      "admin",
    );
  });

  it("does not render owner-row management controls for an admin", async (t) => {
    let router = await setup(t);
    let {
      cookie: _cookie,
      organizationId,
      userId: ownerId,
    } = await signUp(router, "owner@example.com");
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
      routes.organizations.index.href(),
      admin.cookie,
    );
    let switched = await post(
      router,
      routes.organizations.switch.href(),
      { _csrf: switchForm.token, organizationId },
      admin.cookie,
    );
    let adminCookie = readCookie(switched);

    let response = await get(
      router,
      routes.organizations.members.href({ organizationId }),
      adminCookie,
    );
    let html = await response.text();

    assert.equal(response.status, 200);
    assert.ok(!html.includes(ownerId));
    assert.match(html, />Owner</);
  });

  it("lets an owner delete an organization and falls back to another membership", async (t) => {
    let router = await setup(t);
    let { cookie, userId } = await signUp(router, "owner@example.com");
    let disposable = await createOrganizationWithOwner(router.database, {
      name: "Disposable",
      ownerId: userId,
    });
    let switchForm = await loadForm(
      router,
      routes.organizations.index.href(),
      cookie,
    );
    let switched = await post(
      router,
      routes.organizations.switch.href(),
      { _csrf: switchForm.token, organizationId: disposable.id },
      cookie,
    );
    let activeCookie = readCookie(switched);
    let form = await loadForm(
      router,
      routes.organizations.settingsIndex.href({
        organizationId: disposable.id,
      }),
      activeCookie,
    );

    let response = await post(
      router,
      routes.organizations.delete.href({ organizationId: disposable.id }),
      { _csrf: form.token, confirm: "yes" },
      activeCookie,
    );
    assert.equal(response.status, 303);
    assert.equal(
      (await findOrganizationsForUser(router.database, userId)).some(
        (organization) => organization.id === disposable.id,
      ),
      false,
    );
    assert.match(
      await (
        await get(router, routes.dashboard.href(), readCookie(response))
      ).text(),
      /Owner's workspace/,
    );
  });

  it("keeps an account usable after deleting its only organization", async (t) => {
    let router = await setup(t);
    let { cookie, organizationId } = await signUp(router, "solo@example.com");
    let form = await loadForm(
      router,
      routes.organizations.settingsIndex.href({ organizationId }),
      cookie,
    );

    let response = await post(
      router,
      routes.organizations.delete.href({ organizationId }),
      { _csrf: form.token, confirm: "yes" },
      cookie,
    );
    assert.equal(response.status, 303);

    let sessionCookie = readCookie(response);
    let dashboard = await get(router, routes.dashboard.href(), sessionCookie);
    assert.equal(dashboard.status, 200);
    assert.match(await dashboard.text(), /workspace/);

    let organizations = await get(
      router,
      routes.organizations.index.href(),
      sessionCookie,
    );
    assert.equal(organizations.status, 200);
    assert.doesNotMatch(organizations.headers.get("Location") ?? "", /\/login/);
  });

  it("does not let org-scoped routes operate on a non-active organization", async (t) => {
    let router = await setup(t);
    let {
      cookie,
      organizationId: orgA,
      userId,
    } = await signUp(router, "owner@example.com");
    let orgB = await createOrganizationWithOwner(router.database, {
      name: "Org B",
      ownerId: userId,
    });

    let settingsForm = await loadForm(
      router,
      routes.organizations.settingsIndex.href({ organizationId: orgA }),
      cookie,
    );
    let rename = await post(
      router,
      routes.organizations.settingsAction.href({ organizationId: orgB.id }),
      { _csrf: settingsForm.token, name: "Renamed B" },
      cookie,
    );
    assert.equal(rename.status, 303);
    assert.equal(rename.headers.get("Location"), routes.dashboard.href());
    let dashboard = await get(
      router,
      routes.dashboard.href(),
      readCookie(rename),
    );
    assert.match(await dashboard.text(), /That organization isn't active\./);

    let deleteForm = await loadForm(
      router,
      routes.organizations.settingsIndex.href({ organizationId: orgA }),
      cookie,
    );
    let deleted = await post(
      router,
      routes.organizations.delete.href({ organizationId: orgB.id }),
      { _csrf: deleteForm.token, confirm: "yes" },
      cookie,
    );
    assert.equal(deleted.status, 303);
    assert.equal(deleted.headers.get("Location"), routes.dashboard.href());

    let organizations = await findOrganizationsForUser(router.database, userId);
    assert.ok(
      organizations.some((org) => org.id === orgB.id && org.name === "Org B"),
    );
    assert.ok(organizations.some((org) => org.id === orgA));
  });

  it("updates organization settings", async (t) => {
    let router = await setup(t);
    let { cookie, organizationId } = await signUp(router, "owner@example.com");
    let form = await loadForm(
      router,
      routes.organizations.settingsIndex.href({ organizationId }),
      cookie,
    );

    let response = await post(
      router,
      routes.organizations.settingsAction.href({ organizationId }),
      { _csrf: form.token, name: "Renamed Org" },
      cookie,
    );
    assert.equal(response.status, 303);
    let settings = await get(
      router,
      routes.organizations.settingsIndex.href({ organizationId }),
      cookie,
    );
    assert.match(await settings.text(), /Renamed Org/);
  });
});
