import * as assert from "remix/assert";
import { describe, it } from "remix/test";

import {
  get,
  loadForm,
  post,
  readCookie,
  setup,
  signUp,
  type TestRouter,
} from "../../../../test/utils.ts";
import { listPendingInvitations } from "../../../data/invitations.ts";
import { addMember, findMembership } from "../../../data/memberships.ts";
import {
  createOrganizationWithOwner,
  findOrganizationsForUser,
} from "../../../data/organizations.ts";
import { routes } from "../../../routes.ts";

async function membersForm(
  router: TestRouter,
  organizationId: string,
  cookie: string,
) {
  return loadForm(
    router,
    routes.app.settings.members.index.href({ organizationId }),
    cookie,
  );
}

describe("organization routes", () => {
  it("redirects signed-out visitors to sign in", async (t) => {
    let router = await setup(t);
    let response = await get(router, routes.app.organizations.index.href());

    assert.equal(response.status, 303);
    assert.equal(response.headers.get("Location"), routes.login.index.href());
  });

  it("lists the personal organization and its owner role", async (t) => {
    let router = await setup(t);
    let { cookie } = await signUp(router, "owner@example.com");

    let response = await get(
      router,
      routes.app.organizations.index.href(),
      cookie,
    );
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
      routes.app.organizations.new.index.href(),
      cookie,
    );

    let response = await post(
      router,
      routes.app.organizations.new.action.href(),
      { _csrf: form.token, name: "Compiler Lab" },
      cookie,
    );
    assert.equal(response.status, 303);
    let location = response.headers.get("Location");
    assert.ok(location);
    assert.match(location, /^\/app\/[^/]+\/dashboard$/);

    let dashboard = await get(router, location, readCookie(response));
    assert.match(await dashboard.text(), /Compiler Lab/);
  });

  it("re-opens the create drawer with the name issue and typed value", async (t) => {
    let router = await setup(t);
    let { cookie } = await signUp(router, "owner@example.com");
    let form = await loadForm(
      router,
      routes.app.organizations.index.href(),
      cookie,
    );

    let response = await post(
      router,
      routes.app.organizations.new.action.href(),
      { _csrf: form.token, name: `   ${"x".repeat(90)}` },
      cookie,
    );
    let html = await response.text();

    assert.equal(response.status, 400);
    // The dedicated page is gone; the drawer lives in the shell instead.
    assert.match(html, /id="create-organization-drawer"/);
    assert.match(html, /id="organization-name-error"/);
    assert.match(html, /Keep the name under 80 characters/);
    assert.match(html, /value="\s+x{90}"/);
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
      routes.app.organizations.index.href(),
      cookie,
    );

    let response = await post(
      router,
      routes.app.organizations.switch.href(),
      { _csrf: form.token, organizationId: second.id },
      cookie,
    );
    let switchedCookie = readCookie(response);
    assert.equal(response.status, 303);
    assert.equal(
      response.headers.get("Location"),
      routes.app.dashboard.index.href({ organizationId: second.id }),
    );
    assert.match(
      await (
        await get(
          router,
          routes.app.dashboard.index.href({ organizationId: second.id }),
          switchedCookie,
        )
      ).text(),
      /Second Org/,
    );

    let switchForm = await loadForm(
      router,
      routes.app.organizations.index.href(),
      switchedCookie,
    );
    let rejected = await post(
      router,
      routes.app.organizations.switch.href(),
      { _csrf: switchForm.token, organizationId: "not-a-member" },
      switchedCookie,
    );
    assert.equal(rejected.status, 303);
    assert.equal(
      rejected.headers.get("Location"),
      routes.app.organizations.index.href(),
    );
    assert.ok(organizationId !== second.id);
  });

  it("creates an invitation link and shows it to the owner", async (t) => {
    let router = await setup(t);
    let { cookie, organizationId } = await signUp(router, "owner@example.com");
    let form = await membersForm(router, organizationId, cookie);

    let response = await post(
      router,
      routes.app.settings.members.invite.href({ organizationId }),
      { _csrf: form.token, email: "invitee@example.com", role: "member" },
      cookie,
    );

    assert.equal(response.status, 303);
    assert.equal(
      response.headers.get("Location"),
      routes.app.settings.members.index.href({ organizationId }),
    );

    let members = await get(
      router,
      routes.app.settings.members.index.href({ organizationId }),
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

  it("preserves the submitted email and role when the invite form is invalid", async (t) => {
    let router = await setup(t);
    let { cookie, organizationId } = await signUp(router, "owner@example.com");
    let form = await membersForm(router, organizationId, cookie);

    let response = await post(
      router,
      routes.app.settings.members.invite.href({ organizationId }),
      { _csrf: form.token, email: "not-an-email", role: "member" },
      cookie,
    );
    let html = await response.text();

    assert.equal(response.status, 400);
    assert.match(html, /value="not-an-email"/);
    assert.match(html, /<input type="hidden" name="role" value="member" \/>/);
    assert.match(html, /aria-selected="true"[^>]*>Member<\/button>/);
    assert.doesNotMatch(html, /aria-selected="true"[^>]*>Admin<\/button>/);
    assert.match(html, /Expected valid email/);
  });

  it("renders a role issue instead of silently defaulting to Admin", async (t) => {
    let router = await setup(t);
    let { cookie, organizationId } = await signUp(router, "owner@example.com");
    let form = await membersForm(router, organizationId, cookie);

    let response = await post(
      router,
      routes.app.settings.members.invite.href({ organizationId }),
      { _csrf: form.token, email: "invitee@example.com", role: "owner" },
      cookie,
    );
    let html = await response.text();

    assert.equal(response.status, 400);
    assert.match(html, /id="invite-role-error"[^>]*>Choose Admin or Member</);
    assert.doesNotMatch(html, /aria-selected="true"[^>]*>Admin<\/button>/);
    assert.doesNotMatch(html, /aria-selected="true"[^>]*>Member<\/button>/);
    assert.equal(
      (await listPendingInvitations(router.database, organizationId)).length,
      0,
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
    let inviteForm = await membersForm(router, organizationId, memberCookie);
    let denied = await post(
      router,
      routes.app.settings.members.invite.href({ organizationId }),
      { _csrf: inviteForm.token, email: "other@example.com", role: "member" },
      memberCookie,
    );
    assert.equal(denied.status, 303);
    assert.equal(
      denied.headers.get("Location"),
      routes.app.dashboard.index.href({ organizationId }),
    );
    assert.match(
      await (
        await get(
          router,
          routes.app.dashboard.index.href({ organizationId }),
          readCookie(denied),
        )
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
      routes.app.settings.members.memberRole.href({
        organizationId,
        userId: ownerId,
      }),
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
      routes.app.organizations.index.href(),
      admin.cookie,
    );
    let switched = await post(
      router,
      routes.app.organizations.switch.href(),
      { _csrf: switchForm.token, organizationId },
      admin.cookie,
    );
    let adminCookie = readCookie(switched);
    let roleForm = await membersForm(router, organizationId, adminCookie);
    let response = await post(
      router,
      routes.app.settings.members.memberRole.href({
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

  it("does not let an admin remove an owner", async (t) => {
    let router = await setup(t);
    let { organizationId, userId: ownerId } = await signUp(
      router,
      "owner@example.com",
    );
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
    let adminCookie = readCookie(switched);
    let form = await membersForm(router, organizationId, adminCookie);
    let response = await post(
      router,
      routes.app.settings.members.memberRemove.href({
        organizationId,
        userId: ownerId,
      }),
      { _csrf: form.token },
      adminCookie,
    );

    assert.equal(response.status, 303);
    assert.equal(
      (await findMembership(router.database, ownerId, organizationId))?.role,
      "owner",
    );
  });

  it("does not render owner-row management controls for an admin", async (t) => {
    let router = await setup(t);
    let { organizationId, userId: ownerId } = await signUp(
      router,
      "owner@example.com",
    );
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
    let adminCookie = readCookie(switched);

    let response = await get(
      router,
      routes.app.settings.members.index.href({ organizationId }),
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
      routes.app.organizations.index.href(),
      cookie,
    );
    let switched = await post(
      router,
      routes.app.organizations.switch.href(),
      { _csrf: switchForm.token, organizationId: disposable.id },
      cookie,
    );
    let activeCookie = readCookie(switched);
    let form = await loadForm(
      router,
      routes.app.settings.organization.index.href({
        organizationId: disposable.id,
      }),
      activeCookie,
    );

    let response = await post(
      router,
      routes.app.settings.organization.destroy.href({
        organizationId: disposable.id,
      }),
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
    let organizations = await findOrganizationsForUser(router.database, userId);
    let fallbackOrgId = organizations[0].id;
    assert.match(
      await (
        await get(
          router,
          routes.app.dashboard.index.href({ organizationId: fallbackOrgId }),
          readCookie(response),
        )
      ).text(),
      /Owner's workspace/,
    );
  });

  it("keeps an account usable after deleting its only organization", async (t) => {
    let router = await setup(t);
    let { cookie, organizationId } = await signUp(router, "solo@example.com");
    let form = await loadForm(
      router,
      routes.app.settings.organization.index.href({ organizationId }),
      cookie,
    );

    let response = await post(
      router,
      routes.app.settings.organization.destroy.href({ organizationId }),
      { _csrf: form.token, confirm: "yes" },
      cookie,
    );
    assert.equal(response.status, 303);

    let sessionCookie = readCookie(response);
    let appIndex = await get(router, routes.app.index.href(), sessionCookie);
    assert.equal(appIndex.status, 303);
    let dashboardLocation = appIndex.headers.get("Location");
    assert.ok(dashboardLocation);
    let dashboard = await get(router, dashboardLocation, sessionCookie);
    assert.equal(dashboard.status, 200);
    assert.match(await dashboard.text(), /workspace/);

    let organizations = await get(
      router,
      routes.app.organizations.index.href(),
      sessionCookie,
    );
    assert.equal(organizations.status, 200);
    assert.doesNotMatch(organizations.headers.get("Location") ?? "", /\/login/);
  });

  it("uses the URL organization for one request without persisting it", async (t) => {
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

    let response = await get(
      router,
      routes.app.dashboard.index.href({ organizationId: orgB.id }),
      cookie,
    );
    assert.equal(response.status, 200);
    assert.match(await response.text(), /Org B/);

    // A GET selects the URL's organization for that request only; the active
    // organization changes through POST /app/organizations/switch.
    let appIndex = await get(router, routes.app.index.href(), cookie);
    assert.equal(appIndex.status, 303);
    assert.equal(
      appIndex.headers.get("Location"),
      routes.app.dashboard.index.href({ organizationId: orgA }),
    );
    assert.ok(orgA !== orgB.id);
  });

  it("redirects non-member org URLs to active org dashboard with a notice", async (t) => {
    let router = await setup(t);
    let { cookie, organizationId: activeOrgId } = await signUp(
      router,
      "owner@example.com",
    );
    let other = await signUp(router, "other@example.com", "Other");

    let response = await get(
      router,
      routes.app.dashboard.index.href({ organizationId: other.organizationId }),
      cookie,
    );
    assert.equal(response.status, 303);
    assert.equal(
      response.headers.get("Location"),
      routes.app.dashboard.index.href({ organizationId: activeOrgId }),
    );

    let dashboard = await get(
      router,
      routes.app.dashboard.index.href({ organizationId: activeOrgId }),
      readCookie(response),
    );
    assert.match(await dashboard.text(), /That organization isn't active\./);
  });

  it("updates organization settings", async (t) => {
    let router = await setup(t);
    let { cookie, organizationId } = await signUp(router, "owner@example.com");
    let form = await loadForm(
      router,
      routes.app.settings.organization.index.href({ organizationId }),
      cookie,
    );

    let response = await post(
      router,
      routes.app.settings.organization.action.href({ organizationId }),
      { _csrf: form.token, name: "Renamed Org" },
      cookie,
    );
    assert.equal(response.status, 303);
    assert.equal(
      response.headers.get("Location"),
      routes.app.settings.organization.index.href({ organizationId }),
    );
    let settings = await get(
      router,
      routes.app.settings.organization.index.href({ organizationId }),
      readCookie(response),
    );
    assert.match(await settings.text(), /Renamed Org/);
  });

  it("blocks members from posting member role/remove directly", async (t) => {
    let router = await setup(t);
    let { organizationId, userId: ownerId } = await signUp(
      router,
      "owner@example.com",
    );
    let member = await signUp(router, "member@example.com", "Member");
    let target = await signUp(router, "target@example.com", "Target");
    assert.ok(
      await addMember(router.database, {
        userId: member.userId,
        organizationId,
        role: "member",
      }),
    );
    assert.ok(
      await addMember(router.database, {
        userId: target.userId,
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

    let roleForm = await loadForm(
      router,
      routes.app.settings.members.index.href({ organizationId }),
      memberCookie,
    );
    let roleRes = await post(
      router,
      routes.app.settings.members.memberRole.href({
        organizationId,
        userId: target.userId,
      }),
      { _csrf: roleForm.token, role: "admin" },
      memberCookie,
    );
    assert.equal(roleRes.status, 303);
    assert.equal(
      roleRes.headers.get("Location"),
      routes.app.dashboard.index.href({ organizationId }),
    );
    assert.equal(
      (await findMembership(router.database, target.userId, organizationId))
        ?.role,
      "member",
    );

    let removeForm = await loadForm(
      router,
      routes.app.settings.members.index.href({ organizationId }),
      memberCookie,
    );
    let removeRes = await post(
      router,
      routes.app.settings.members.memberRemove.href({
        organizationId,
        userId: target.userId,
      }),
      { _csrf: removeForm.token },
      memberCookie,
    );
    assert.equal(removeRes.status, 303);
    assert.equal(
      removeRes.headers.get("Location"),
      routes.app.dashboard.index.href({ organizationId }),
    );
    assert.ok(
      await findMembership(router.database, target.userId, organizationId),
    );
    assert.ok(await findMembership(router.database, ownerId, organizationId));
  });

  it("rejects sensitive mutations when CSRF token is missing or invalid", async (t) => {
    let router = await setup(t);
    let { cookie, organizationId, userId } = await signUp(
      router,
      "owner@example.com",
    );
    let target = await signUp(router, "target@example.com", "Target");
    assert.ok(
      await addMember(router.database, {
        userId: target.userId,
        organizationId,
        role: "member",
      }),
    );

    for (let badToken of ["", "not-the-token"]) {
      let create = await post(
        router,
        routes.app.organizations.new.action.href(),
        { _csrf: badToken, name: "Nope" },
        cookie,
      );
      assert.equal(create.status, 403, `org create csrf ${badToken}`);

      let sw = await post(
        router,
        routes.app.organizations.switch.href(),
        { _csrf: badToken, organizationId },
        cookie,
      );
      assert.equal(sw.status, 403, `org switch csrf ${badToken}`);

      let role = await post(
        router,
        routes.app.settings.members.memberRole.href({
          organizationId,
          userId: target.userId,
        }),
        { _csrf: badToken, role: "admin" },
        cookie,
      );
      assert.equal(role.status, 403, `member role csrf ${badToken}`);

      let remove = await post(
        router,
        routes.app.settings.members.memberRemove.href({
          organizationId,
          userId: target.userId,
        }),
        { _csrf: badToken },
        cookie,
      );
      assert.equal(remove.status, 403, `member remove csrf ${badToken}`);
    }

    // Target was not changed by rejected requests.
    assert.equal(
      (await findMembership(router.database, target.userId, organizationId))
        ?.role,
      "member",
    );
  });
});
