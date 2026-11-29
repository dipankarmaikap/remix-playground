import * as assert from "remix/assert";
import { type TestContext, describe, it } from "remix/test";

import { createTestRouter } from "../../test/router.ts";
import {
  get,
  hasSessionCookie,
  loadForm,
  post,
  readCookie,
  type TestRouter,
} from "../../test/utils.ts";
import { users } from "../data/tables.ts";
import { routes } from "../routes.ts";

async function setup(t: TestContext): Promise<TestRouter> {
  let router = await createTestRouter(t);
  t.after(() => router.rateLimiter.reset());
  return router;
}

async function register(
  router: TestRouter,
  email: string,
  password = "correct-horse-battery-staple",
) {
  let form = await loadForm(router, routes.register.index.href());
  let response = await post(
    router,
    routes.register.action.href(),
    { _csrf: form.token, name: "Ada Lovelace", email, password },
    form.cookie,
  );
  assert.equal(response.status, 303);
  assert.equal(response.headers.get("Location"), routes.dashboard.href());
  assert.match(response.headers.get("Cache-Control") ?? "", /no-store/);
  return readCookie(response);
}

describe("csrf origin", () => {
  async function setupProxyRouter(t: TestContext): Promise<TestRouter> {
    let router = await createTestRouter(t, {
      csrfOrigin: "https://example.com",
    });
    t.after(() => router.rateLimiter.reset());
    return router;
  }

  it("accepts the client-facing HTTPS origin on an HTTP request URL", async (t) => {
    let router = await setupProxyRouter(t);
    let form = await loadForm(router, routes.register.index.href());

    // A TLS-terminating proxy forwards to http://localhost while the browser
    // sends Origin: https://example.com. The configured public origin must be
    // used for the check instead of the internal request URL.
    let response = await router.fetch(
      new Request(new URL(routes.register.action.href(), "http://localhost"), {
        method: "POST",
        headers: {
          Origin: "https://example.com",
          "Content-Type": "application/x-www-form-urlencoded",
          Cookie: form.cookie,
        },
        body: new URLSearchParams({
          _csrf: form.token,
          name: "Ada Lovelace",
          email: "proxy@example.com",
          password: "correct-horse-battery-staple",
        }),
      }),
    );

    assert.equal(response.status, 303);
  });

  it("rejects an origin other than the configured one", async (t) => {
    let router = await setupProxyRouter(t);
    let response = await router.fetch(
      new Request(new URL(routes.register.action.href(), "http://localhost"), {
        method: "POST",
        headers: { Origin: "https://evil.example" },
      }),
    );

    assert.equal(response.status, 403);
    assert.match(await response.text(), /invalid CSRF origin/);
  });
});

describe("home route", () => {
  it("GET / returns the home page", async (t) => {
    let router = await setup(t);

    let response = await get(router, routes.home.href());

    assert.equal(response.status, 200);
    assert.match(response.headers.get("Content-Type") ?? "", /text\/html/);
    assert.match(await response.text(), /<html[\s>]/);
  });

  it("does not set a session cookie for anonymous page or asset requests", async (t) => {
    let router = await setup(t);

    for (let path of [
      routes.home.href(),
      routes.assets.href({ path: "app/routes.ts" }),
    ]) {
      let response = await get(router, path);
      assert.equal(response.status, 200, `expected ${path} to be served`);
      assert.ok(
        !hasSessionCookie(response),
        `${path} should not set __session`,
      );
    }
  });
});

describe("health route", () => {
  it("GET /health returns a small no-store JSON probe without a session", async (t) => {
    let router = await setup(t);

    let response = await get(router, routes.health.href());

    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { status: "ok" });
    assert.match(response.headers.get("Cache-Control") ?? "", /no-store/);
    assert.ok(!hasSessionCookie(response));
  });
});

describe("assets route", () => {
  it("serves allow-listed module files", async (t) => {
    let router = await setup(t);

    for (let file of [
      "app/routes.ts",
      "app/ui/public/styles.ts",
      "app/actions/public/entry.ts",
    ]) {
      let response = await get(router, routes.assets.href({ path: file }));
      assert.equal(response.status, 200, `expected ${file} to be served`);
    }
  });

  it("returns 404 for disallowed and missing files", async (t) => {
    let router = await setup(t);

    for (let file of [
      "app/session/index.ts",
      "app/middleware/rate-limit.ts",
      "app/does-not-exist.ts",
    ]) {
      let response = await get(router, routes.assets.href({ path: file }));
      assert.equal(response.status, 404, `expected ${file} to be denied`);
    }
  });
});

describe("dashboard route", () => {
  it("redirects an anonymous visitor and shows the flash notice exactly once", async (t) => {
    let router = await setup(t);

    let gated = await get(router, routes.dashboard.href());
    assert.equal(gated.status, 303);
    assert.equal(gated.headers.get("Location"), routes.login.index.href());
    assert.match(gated.headers.get("Cache-Control") ?? "", /no-store/);
    let flashCookie = readCookie(gated);

    let withNotice = await get(router, routes.login.index.href(), flashCookie);
    let noticeHtml = await withNotice.text();
    assert.equal(withNotice.status, 200);
    assert.match(
      noticeHtml,
      /role="status"[^>]*>Sign in to view your dashboard\.</,
    );
    let clearedCookie = readCookie(withNotice);

    let again = await get(router, routes.login.index.href(), clearedCookie);
    let againHtml = await again.text();
    assert.equal(again.status, 200);
    assert.ok(!againHtml.includes("Sign in to view your dashboard."));
    assert.ok(!againHtml.includes('role="status"'));
  });

  it("redirects when the session references a deleted user", async (t) => {
    let router = await setup(t);
    let cookie = await register(router, "ada@example.com");

    // Delete the user but keep the signed session cookie: the auth scheme can
    // no longer verify its userId, so requireAuth's onFailure must fire. The
    // credentials row is removed with it by the foreign key's ON DELETE CASCADE.
    let user = await router.database.findOne(users, {
      where: { email: "ada@example.com" },
    });
    assert.ok(user);
    await router.database.delete(users, user.id);

    let response = await get(router, routes.dashboard.href(), cookie);
    assert.equal(response.status, 303);
    assert.equal(response.headers.get("Location"), routes.login.index.href());
  });

  it("renders the sidebar with the dashboard link marked current", async (t) => {
    let router = await setup(t);
    let cookie = await register(router, "ada@example.com");

    let response = await get(router, routes.dashboard.href(), cookie);
    let html = await response.text();

    assert.equal(response.status, 200);
    assert.match(html, /<h1[^>]*>Dashboard<\/h1>/);
    assert.match(html, /aria-label="Primary"/);
    assert.match(html, /aria-current="page"[^>]*>Dashboard</);
    assert.match(html, new RegExp(`href="${routes.settings.href()}"`));
  });
});

describe("settings route", () => {
  it("redirects an anonymous visitor with a flash notice", async (t) => {
    let router = await setup(t);

    let gated = await get(router, routes.settings.href());
    assert.equal(gated.status, 303);
    assert.equal(gated.headers.get("Location"), routes.login.index.href());
    assert.match(gated.headers.get("Cache-Control") ?? "", /no-store/);

    let withNotice = await get(
      router,
      routes.login.index.href(),
      readCookie(gated),
    );
    assert.match(
      await withNotice.text(),
      /role="status"[^>]*>Sign in to view your settings\.</,
    );
  });

  it("renders the sidebar with settings current and a sign-out form", async (t) => {
    let router = await setup(t);
    let cookie = await register(router, "ada@example.com");

    let response = await get(router, routes.settings.href(), cookie);
    let html = await response.text();

    assert.equal(response.status, 200);
    assert.match(html, /<h1[^>]*>Settings<\/h1>/);
    assert.match(html, /aria-current="page"[^>]*>Settings</);
    assert.match(html, new RegExp(`href="${routes.dashboard.href()}"`));

    let form = await loadForm(router, routes.settings.href(), cookie);
    assert.ok(
      form.token,
      "expected the sidebar sign-out form to carry a token",
    );
  });

  it("signs out using the sidebar form on the settings page", async (t) => {
    let router = await setup(t);
    let authCookie = await register(router, "ada@example.com");
    let form = await loadForm(router, routes.settings.href(), authCookie);

    let response = await post(
      router,
      routes.logout.href(),
      { _csrf: form.token },
      form.cookie,
    );

    assert.equal(response.status, 303);
    assert.equal(response.headers.get("Location"), routes.home.href());
    let gated = await get(router, routes.settings.href(), readCookie(response));
    assert.equal(gated.status, 303);
  });
});

describe("logout route", () => {
  it("clears the session cookie on sign out", async (t) => {
    let router = await setup(t);
    let authCookie = await register(router, "ada@example.com");
    let dashboardForm = await loadForm(
      router,
      routes.dashboard.href(),
      authCookie,
    );

    let response = await post(
      router,
      routes.logout.href(),
      { _csrf: dashboardForm.token },
      dashboardForm.cookie,
    );

    assert.equal(response.status, 303);
    assert.equal(response.headers.get("Location"), routes.home.href());
    assert.match(response.headers.get("Cache-Control") ?? "", /no-store/);

    let setCookie = response.headers
      .getSetCookie()
      .find((header) => header.startsWith("__session="));
    assert.ok(setCookie, "expected a raw __session Set-Cookie header");
    assert.match(setCookie, /^__session=;/);

    let gated = await get(
      router,
      routes.dashboard.href(),
      readCookie(response),
    );
    assert.equal(gated.status, 303);
  });

  it("rejects sign out without a CSRF token", async (t) => {
    let router = await setup(t);
    let authCookie = await register(router, "ada@example.com");

    let response = await post(router, routes.logout.href(), {}, authCookie);

    assert.equal(response.status, 403);
    assert.ok(
      !hasSessionCookie(response),
      "a rejected sign out must not set a session cookie",
    );
  });
});
