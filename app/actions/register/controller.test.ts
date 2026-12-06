import * as assert from "remix/assert";
import { describe, it } from "remix/test";

import {
  assertInvalidField,
  get,
  hasSessionCookie,
  loadForm,
  post,
  readCookie,
  setup,
} from "../../../test/utils.ts";
import { findOrganizationsForUser } from "../../data/organizations.ts";
import { findUserByEmail } from "../../data/users.ts";
import { routes } from "../../routes.ts";

describe("register route", () => {
  it("renders the sign-up form", async (t) => {
    let router = await setup(t);

    let response = await get(router, routes.register.index.href());
    let html = await response.text();

    assert.equal(response.status, 200);
    assert.match(html, /autocomplete="name"/);
    assert.match(html, /autocomplete="new-password"/);
    assert.match(html, /maxlength="254"/);
    assert.match(html, /maxlength="1024"/);
    assert.match(html, />Create account</);
  });

  it("registers and lands on the org dashboard", async (t) => {
    let router = await setup(t);
    let form = await loadForm(router, routes.register.index.href());

    let response = await post(
      router,
      routes.register.action.href(),
      {
        _csrf: form.token,
        name: "Ada Lovelace",
        email: "ada@example.com",
        password: "correct-horse-battery-staple",
      },
      form.cookie,
    );

    assert.equal(response.status, 303);
    let user = await findUserByEmail(router.database, "ada@example.com");
    assert.ok(user);
    let organizations = await findOrganizationsForUser(
      router.database,
      user.id,
    );
    assert.equal(
      response.headers.get("Location"),
      routes.app.dashboard.index.href({ organizationId: organizations[0].id }),
    );
  });

  it("returns 400 with field messages for an invalid email and a 7-character password", async (t) => {
    let router = await setup(t);
    let form = await loadForm(router, routes.register.index.href());

    let response = await post(
      router,
      routes.register.action.href(),
      {
        _csrf: form.token,
        name: "Ada Lovelace",
        email: "not-an-email",
        password: "short12",
      },
      form.cookie,
    );
    let html = await response.text();

    assert.equal(response.status, 400);
    assertInvalidField(html, "email", "Expected valid email");
    assertInvalidField(
      html,
      "password",
      "Use a password with at least 8 characters",
    );
  });

  it("returns 400 for overlong name, email and password fields", async (t) => {
    let router = await setup(t);
    let form = await loadForm(router, routes.register.index.href());

    let response = await post(
      router,
      routes.register.action.href(),
      {
        _csrf: form.token,
        name: "x".repeat(81),
        email: `${"a".repeat(250)}@example.com`,
        password: "y".repeat(1025),
      },
      form.cookie,
    );
    let html = await response.text();

    assert.equal(response.status, 400);
    assert.match(html, /Keep your name under 80 characters/);
    assert.match(html, /Keep your email under 254 characters/);
    assert.match(html, /Keep your password under 1024 characters/);
    assert.match(html, /id="name"[^>]*aria-invalid="true"/);
    assert.match(html, /name="email"[^>]*aria-invalid="true"/);
    assert.match(html, /name="password"[^>]*aria-invalid="true"/);
  });

  it("rejects a POST without _csrf with 403 and no session cookie", async (t) => {
    let router = await setup(t);
    let form = await loadForm(router, routes.register.index.href());

    let response = await post(
      router,
      routes.register.action.href(),
      {
        name: "Ada Lovelace",
        email: "ada@example.com",
        password: "correct-horse-battery-staple",
      },
      form.cookie,
    );

    assert.equal(response.status, 403);
    assert.ok(
      !hasSessionCookie(response),
      "a rejected POST must not set a session cookie",
    );

    let gated = await get(router, routes.app.index.href(), form.cookie);
    assert.equal(
      gated.status,
      303,
      "the rejected session must not be authenticated",
    );
  });

  it("returns a generic 400 for a duplicate email", async (t) => {
    let router = await setup(t);
    let email = "ada@example.com";

    let first = await loadForm(router, routes.register.index.href());
    let created = await post(
      router,
      routes.register.action.href(),
      {
        _csrf: first.token,
        name: "Ada Lovelace",
        email,
        password: "correct-horse-battery-staple",
      },
      first.cookie,
    );
    assert.equal(created.status, 303);

    let second = await loadForm(router, routes.register.index.href());
    let response = await post(
      router,
      routes.register.action.href(),
      {
        _csrf: second.token,
        name: "Someone Else",
        email,
        password: "another-good-password",
      },
      second.cookie,
    );
    let html = await response.text();

    assert.equal(response.status, 400);
    assert.match(
      html,
      /We couldn.t create your account\. Check your details and try again\./,
    );
    assert.ok(
      !html.includes("already exists"),
      "duplicate copy must not confirm account existence",
    );
  });

  it("throttles repeated registration POSTs", async (t) => {
    let router = await setup(t, { rateLimit: { max: 1, windowMs: 60_000 } });
    let form = await loadForm(router, routes.register.index.href());

    let first = await post(
      router,
      routes.register.action.href(),
      {
        _csrf: form.token,
        name: "Ada Lovelace",
        email: "ada@example.com",
        password: "correct-horse-battery-staple",
      },
      form.cookie,
    );
    assert.notEqual(first.status, 429);

    let blocked = await post(
      router,
      routes.register.action.href(),
      {
        _csrf: form.token,
        name: "Ada Lovelace",
        email: "ada2@example.com",
        password: "correct-horse-battery-staple",
      },
      form.cookie,
    );
    assert.equal(blocked.status, 429);
    assert.match(blocked.headers.get("Retry-After") ?? "", /^\d+$/);
    assert.match(blocked.headers.get("Cache-Control") ?? "", /no-store/);
  });
});
