import * as assert from "remix/assert";
import { type TestContext, describe, it } from "remix/test";

import { createTestRouter } from "../../../test/router.ts";
import {
  assertInvalidField,
  get,
  hasSessionCookie,
  loadForm,
  post,
  readCookie,
  type TestRouter,
} from "../../../test/utils.ts";
import { findOrganizationsForUser } from "../../data/organizations.ts";
import { createUser, findUserByEmail } from "../../data/users.ts";
import { routes } from "../../routes.ts";

async function setup(t: TestContext): Promise<TestRouter> {
  let router = await createTestRouter(t);
  t.after(() => router.rateLimiter.reset());
  return router;
}

async function signIn(
  router: TestRouter,
  email: string,
  password: string,
): Promise<{ cookie: string; organizationId: string }> {
  let form = await loadForm(router, routes.login.index.href());
  let response = await post(
    router,
    routes.login.action.href(),
    { _csrf: form.token, email, password },
    form.cookie,
  );
  assert.equal(response.status, 303);
  let user = await findUserByEmail(router.database, email);
  assert.ok(user);
  let organizations = await findOrganizationsForUser(router.database, user.id);
  let organizationId = organizations[0].id;
  assert.equal(
    response.headers.get("Location"),
    routes.app.dashboard.index.href({ organizationId }),
  );
  assert.match(response.headers.get("Cache-Control") ?? "", /no-store/);
  return { cookie: readCookie(response), organizationId };
}

describe("login route", () => {
  it("renders the sign-in form", async (t) => {
    let router = await setup(t);

    let response = await get(router, routes.login.index.href());
    let html = await response.text();

    assert.equal(response.status, 200);
    assert.match(html, /autocomplete="username"/);
    assert.match(html, /autocomplete="current-password"/);
    assert.match(html, /maxlength="254"/);
    assert.match(html, /maxlength="1024"/);
    assert.match(html, />Sign in</);
  });

  it("returns 400 with field messages for an invalid email and an empty password", async (t) => {
    let router = await setup(t);
    let form = await loadForm(router, routes.login.index.href());

    let response = await post(
      router,
      routes.login.action.href(),
      { _csrf: form.token, email: "not-an-email", password: "" },
      form.cookie,
    );
    let html = await response.text();

    assert.equal(response.status, 400);
    assertInvalidField(html, "email", "Expected valid email");
    assertInvalidField(html, "password", "Enter your password");
  });

  it("returns 400 for an overlong password and email", async (t) => {
    let router = await setup(t);
    let form = await loadForm(router, routes.login.index.href());

    let response = await post(
      router,
      routes.login.action.href(),
      {
        _csrf: form.token,
        email: `${"a".repeat(250)}@example.com`,
        password: "x".repeat(1025),
      },
      form.cookie,
    );
    let html = await response.text();

    assert.equal(response.status, 400);
    assert.match(html, /Keep your email under 254 characters/);
    assert.match(html, /Keep your password under 1024 characters/);
    assert.match(html, /name="email"[^>]*aria-invalid="true"/);
    assert.match(html, /name="password"[^>]*aria-invalid="true"/);
  });

  it("returns the generic 401 copy for an unknown email and starts no session", async (t) => {
    let router = await setup(t);
    let form = await loadForm(router, routes.login.index.href());

    let response = await post(
      router,
      routes.login.action.href(),
      {
        _csrf: form.token,
        email: "nobody@example.com",
        password: "correct-horse-battery-staple",
      },
      form.cookie,
    );
    let html = await response.text();

    assert.equal(response.status, 401);
    assert.match(html, /That email and password don.t match\./);
    assert.ok(
      !html.includes("already exists"),
      "login must not confirm account existence",
    );
    assert.ok(
      !hasSessionCookie(response),
      "a failed login must not set a session cookie",
    );
  });

  it("rejects a wrong password without creating a session", async (t) => {
    let router = await setup(t);
    await createUser(router.database, {
      name: "Grace Hopper",
      email: "grace@example.com",
      password: "a-very-good-password",
    });
    let form = await loadForm(router, routes.login.index.href());

    let response = await post(
      router,
      routes.login.action.href(),
      {
        _csrf: form.token,
        email: "grace@example.com",
        password: "the-wrong-password",
      },
      form.cookie,
    );

    assert.equal(response.status, 401);
    assert.ok(!hasSessionCookie(response));
  });

  it("rotates the session id and signs the cookie with the expected attributes", async (t) => {
    let router = await setup(t);
    await createUser(router.database, {
      name: "Ada Lovelace",
      email: "ada@example.com",
      password: "correct-horse-battery-staple",
    });
    let form = await loadForm(router, routes.login.index.href());
    let before = form.cookie;

    let response = await post(
      router,
      routes.login.action.href(),
      {
        _csrf: form.token,
        email: "ada@example.com",
        password: "correct-horse-battery-staple",
      },
      before,
    );

    assert.equal(response.status, 303);
    let after = readCookie(response);
    assert.notEqual(after, before, "login must rotate the session id");

    let setCookie = response.headers
      .getSetCookie()
      .find((header) => header.startsWith("__session="));
    assert.ok(setCookie, "expected a raw __session Set-Cookie header");
    assert.match(setCookie, /HttpOnly/);
    assert.match(setCookie, /Max-Age=604800/);
    assert.match(setCookie, /Path=\//);
    assert.match(setCookie, /SameSite=Lax/);
    assert.ok(
      !/Secure/i.test(setCookie),
      "test-mode cookies must not be Secure",
    );
  });

  it("shows the exact signed-in email on the dashboard", async (t) => {
    let router = await setup(t);
    let email = "ada@example.com";
    await createUser(router.database, {
      name: "Ada Lovelace",
      email,
      password: "correct-horse-battery-staple",
    });

    let { cookie, organizationId } = await signIn(
      router,
      email,
      "correct-horse-battery-staple",
    );
    let dashboard = await get(
      router,
      routes.app.dashboard.index.href({ organizationId }),
      cookie,
    );
    let html = await dashboard.text();

    assert.equal(dashboard.status, 200);
    assert.ok(html.includes("Ada Lovelace"));
    assert.ok(html.includes(email));
  });

  it("still renders the form for an already signed-in visitor", async (t) => {
    let router = await setup(t);
    await createUser(router.database, {
      name: "Ada Lovelace",
      email: "ada@example.com",
      password: "correct-horse-battery-staple",
    });
    let { cookie } = await signIn(
      router,
      "ada@example.com",
      "correct-horse-battery-staple",
    );

    let response = await get(router, routes.login.index.href(), cookie);
    let html = await response.text();

    assert.equal(response.status, 200);
    assert.match(html, /autocomplete="current-password"/);
    assert.match(html, />Sign in</);
  });
});
