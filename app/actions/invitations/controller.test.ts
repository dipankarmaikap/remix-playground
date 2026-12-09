import * as assert from "remix/assert";
import { describe, it } from "remix/test";

import {
  get,
  loadForm,
  post,
  readCookie,
  registerAccount,
  setup,
  type TestRouter,
} from "../../../test/utils.ts";
import { createInvitation, cancelInvitation } from "../../data/invitations.ts";
import { findMembership } from "../../data/memberships.ts";
import {
  deleteOrganization,
  findOrganizationsForUser,
} from "../../data/organizations.ts";
import { invitations } from "../../data/tables.ts";
import { findUserByEmail } from "../../data/users.ts";
import { routes } from "../../routes.ts";

async function invite(
  router: TestRouter,
  email = "invitee@example.com",
  role: "admin" | "member" = "member",
) {
  let ownerCookie = await registerAccount(router, {
    name: "Owner",
    email: "owner@example.com",
    password: "correct-horse-battery-staple",
  });
  let owner = await findUserByEmail(router.database, "owner@example.com");
  assert.ok(owner);
  let organizations = await findOrganizationsForUser(router.database, owner.id);
  let { token, invitation } = await createInvitation(router.database, {
    organizationId: organizations[0].id,
    email,
    role,
    invitedBy: owner.id,
  });
  return {
    ownerCookie,
    token,
    organizationId: organizations[0].id,
    invitation,
  };
}

describe("invitation routes", () => {
  it("returns a friendly 404 for an unknown token", async (t) => {
    let router = await setup(t);
    let response = await get(
      router,
      routes.invitations.show.href({ token: "not-a-token" }),
    );

    assert.equal(response.status, 404);
    assert.match(await response.text(), /Invitation unavailable/);
  });

  it("remembers the token for a signed-out visitor and returns to it after sign up", async (t) => {
    let router = await setup(t);
    let { token } = await invite(router);

    let show = await get(router, routes.invitations.show.href({ token }));
    assert.equal(show.status, 200);
    assert.match(await show.text(), /You're invited/);
    let cookie = readCookie(show);

    let form = await loadForm(router, routes.register.index.href(), cookie);
    let response = await post(
      router,
      routes.register.action.href(),
      {
        _csrf: form.token,
        name: "Invitee",
        email: "invitee@example.com",
        password: "correct-horse-battery-staple",
      },
      form.cookie,
    );

    assert.equal(response.status, 303);
    assert.equal(
      response.headers.get("Location"),
      routes.invitations.show.href({ token }),
    );
  });

  it("accepts an invitation and switches to the joined organization", async (t) => {
    let router = await setup(t);
    let { token, organizationId } = await invite(router);
    let inviteeCookie = await registerAccount(router, {
      name: "Invitee",
      email: "invitee@example.com",
      password: "correct-horse-battery-staple",
    });

    let show = await get(
      router,
      routes.invitations.show.href({ token }),
      inviteeCookie,
    );
    let html = await show.text();
    assert.equal(show.status, 200);
    assert.match(html, /Join an organization/);
    assert.match(html, />Accept invitation</);

    let form = await loadForm(
      router,
      routes.invitations.show.href({ token }),
      inviteeCookie,
    );
    let response = await post(
      router,
      routes.invitations.accept.href({ token }),
      { _csrf: form.token },
      inviteeCookie,
    );
    assert.equal(response.status, 303);
    assert.equal(
      response.headers.get("Location"),
      routes.app.dashboard.index.href({ organizationId }),
    );

    let invitee = await findUserByEmail(router.database, "invitee@example.com");
    assert.ok(invitee);
    assert.equal(
      (await findMembership(router.database, invitee.id, organizationId))?.role,
      "member",
    );
    let dashboard = await get(
      router,
      routes.app.dashboard.index.href({ organizationId }),
      readCookie(response),
    );
    assert.match(await dashboard.text(), /Owner's workspace/);
  });

  it("refuses an invitation addressed to another account", async (t) => {
    let router = await setup(t);
    let { token } = await invite(router);
    let otherCookie = await registerAccount(router, {
      name: "Other",
      email: "other@example.com",
      password: "correct-horse-battery-staple",
    });

    let show = await get(
      router,
      routes.invitations.show.href({ token }),
      otherCookie,
    );
    assert.equal(show.status, 200);
    assert.match(await show.text(), /Wrong account/);

    let form = await loadForm(
      router,
      routes.invitations.show.href({ token }),
      otherCookie,
    );
    let response = await post(
      router,
      routes.invitations.accept.href({ token }),
      { _csrf: form.token },
      otherCookie,
    );
    assert.equal(response.status, 404);
  });

  it("returns 404 for an expired invitation link", async (t) => {
    let router = await setup(t);
    let { token, invitation } = await invite(router);

    await router.database.update(invitations, invitation.id, {
      expires_at: new Date(Date.now() - 1000).toISOString(),
    });

    let response = await get(router, routes.invitations.show.href({ token }));
    assert.equal(response.status, 404);
  });

  it("returns 404 for a canceled invitation link", async (t) => {
    let router = await setup(t);
    let { token, organizationId, invitation } = await invite(router);

    assert.ok(
      await cancelInvitation(router.database, {
        organizationId,
        invitationId: invitation.id,
      }),
    );

    let response = await get(router, routes.invitations.show.href({ token }));
    assert.equal(response.status, 404);
  });

  it("returns 404 for a superseded invitation link", async (t) => {
    let router = await setup(t);
    let {
      token: firstToken,
      organizationId,
      invitation,
    } = await invite(router);
    let { token: secondToken } = await createInvitation(router.database, {
      organizationId,
      email: invitation.email,
      role: "member",
      invitedBy: invitation.invited_by,
    });

    assert.equal(
      (await get(router, routes.invitations.show.href({ token: firstToken })))
        .status,
      404,
    );
    assert.equal(
      (await get(router, routes.invitations.show.href({ token: secondToken })))
        .status,
      200,
    );
  });

  it("returns handled 404 when the invited organization was deleted", async (t) => {
    let router = await setup(t);
    let { token, organizationId } = await invite(router);
    let inviteeCookie = await registerAccount(router, {
      name: "Invitee",
      email: "invitee@example.com",
      password: "correct-horse-battery-staple",
    });

    assert.ok(await deleteOrganization(router.database, organizationId));

    let show = await get(
      router,
      routes.invitations.show.href({ token }),
      inviteeCookie,
    );
    assert.equal(show.status, 404);
    assert.match(await show.text(), /Invitation unavailable/);

    // Load a CSRF token from an authenticated page (invitation page is now 404).
    let form = await loadForm(
      router,
      routes.app.organizations.new.index.href(),
      inviteeCookie,
    );
    let accept = await post(
      router,
      routes.invitations.accept.href({ token }),
      { _csrf: form.token },
      form.cookie,
    );
    assert.equal(accept.status, 404);
  });

  it("rejects invite accept when CSRF token is missing or invalid", async (t) => {
    let router = await setup(t);
    let { token } = await invite(router);
    let inviteeCookie = await registerAccount(router, {
      name: "Invitee",
      email: "invitee@example.com",
      password: "correct-horse-battery-staple",
    });

    for (let badToken of ["", "not-the-token"]) {
      let response = await post(
        router,
        routes.invitations.accept.href({ token }),
        { _csrf: badToken },
        inviteeCookie,
      );
      assert.equal(response.status, 403);
    }
  });
});
