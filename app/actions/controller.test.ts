import * as assert from "remix/assert";
import { type TestContext, describe, it } from "remix/test";

import {
  get,
  hasSessionCookie,
  loadForm,
  post,
  readCookie,
  setup,
  type TestRouter,
} from "../../test/utils.ts";
import { appConfig } from "../config.ts";
import { findOrganizationsForUser } from "../data/organizations.ts";
import { users } from "../data/tables.ts";
import { findUserByEmail } from "../data/users.ts";
import { routes } from "../routes.ts";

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
  let user = await findUserByEmail(router.database, email);
  assert.ok(user);
  let organizations = await findOrganizationsForUser(router.database, user.id);
  assert.equal(
    response.headers.get("Location"),
    routes.app.dashboard.index.href({ organizationId: organizations[0].id }),
  );
  assert.match(response.headers.get("Cache-Control") ?? "", /no-store/);
  return { cookie: readCookie(response), organizationId: organizations[0].id };
}

describe("csrf origin", () => {
  async function setupProxyRouter(t: TestContext): Promise<TestRouter> {
    return setup(t, { csrfOrigin: "https://example.com" });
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

describe("not found", () => {
  it("renders the owned 404 page with a nonce-based CSP", async (t) => {
    let router = await setup(t);

    let response = await get(router, "/definitely-not-a-real-page");

    assert.equal(response.status, 404);
    assert.match(response.headers.get("Cache-Control") ?? "", /no-store/);
    let body = await response.text();
    assert.match(body, /Page not found/);
    assert.match(body, /Go home/);
    assert.match(body, /<script[^>]+nonce=/);

    let csp = response.headers.get("Content-Security-Policy") ?? "";
    assert.match(csp, /script-src[^;]*'nonce-/);
    assert.ok(
      !/script-src[^;]*unsafe-inline/.test(csp),
      "scripts must not allow unsafe-inline",
    );
    assert.ok(
      !csp.includes("style-src-attr"),
      "no style attributes should need unsafe-inline",
    );
  });

  it("allows the HMR event origin in the CSP when HMR is enabled", async (t) => {
    let router = await setup(t, { hmr: true });

    let response = await get(router, "/definitely-not-a-real-page");
    let csp = response.headers.get("Content-Security-Policy") ?? "";

    assert.ok(
      csp.includes(`http://127.0.0.1:${appConfig.hmrPort}`),
      `expected the HMR origin in ${csp}`,
    );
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

    let gated = await get(router, routes.app.index.href());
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
    let { cookie, organizationId } = await register(router, "ada@example.com");

    let user = await router.database.findOne(users, {
      where: { email: "ada@example.com" },
    });
    assert.ok(user);
    await router.database.delete(users, user.id);

    let response = await get(
      router,
      routes.app.dashboard.index.href({ organizationId }),
      cookie,
    );
    assert.equal(response.status, 303);
    assert.equal(response.headers.get("Location"), routes.login.index.href());
  });

  it("renders the sidebar with the dashboard link marked current", async (t) => {
    let router = await setup(t);
    let { cookie, organizationId } = await register(router, "ada@example.com");

    let response = await get(
      router,
      routes.app.dashboard.index.href({ organizationId }),
      cookie,
    );
    let html = await response.text();

    assert.equal(response.status, 200);
    assert.match(html, /<h1[^>]*>Dashboard<\/h1>/);
    assert.match(html, /aria-label="Primary"/);
    assert.match(html, /aria-current="page"[\s\S]*?>Dashboard</);
    assert.match(
      html,
      new RegExp(
        `href="${routes.app.settings.profile.index.href({ organizationId })}"`,
      ),
    );
  });
});

describe("settings route", () => {
  it("redirects an anonymous visitor with a flash notice", async (t) => {
    let router = await setup(t);
    let { organizationId } = await register(router, "owner@example.com");

    let gated = await get(
      router,
      routes.app.settings.profile.index.href({ organizationId }),
    );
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

  it("renders settings with profile current and a sign-out form", async (t) => {
    let router = await setup(t);
    let { cookie, organizationId } = await register(router, "ada@example.com");

    let response = await get(
      router,
      routes.app.settings.profile.index.href({ organizationId }),
      cookie,
    );
    let html = await response.text();

    assert.equal(response.status, 200);
    assert.match(html, /<h1[^>]*>Settings<\/h1>/);
    assert.match(html, /aria-label="Settings"/);
    assert.match(html, /aria-current="page"[^>]*>Profile</);
    assert.match(
      html,
      new RegExp(
        `href="${routes.app.dashboard.index.href({ organizationId })}"`,
      ),
    );

    let form = await loadForm(
      router,
      routes.app.settings.profile.index.href({ organizationId }),
      cookie,
    );
    assert.ok(form.token, "expected a CSRF token");
  });

  it("signs out using the sidebar form on the settings page", async (t) => {
    let router = await setup(t);
    let { cookie, organizationId } = await register(router, "ada@example.com");
    let form = await loadForm(
      router,
      routes.app.settings.profile.index.href({ organizationId }),
      cookie,
    );

    let response = await post(
      router,
      routes.logout.href(),
      { _csrf: form.token },
      form.cookie,
    );

    assert.equal(response.status, 303);
    assert.equal(response.headers.get("Location"), routes.home.href());
    let gated = await get(
      router,
      routes.app.settings.profile.index.href({ organizationId }),
      readCookie(response),
    );
    assert.equal(gated.status, 303);
  });
});

describe("logout route", () => {
  it("clears the session cookie on sign out", async (t) => {
    let router = await setup(t);
    let { cookie, organizationId } = await register(router, "ada@example.com");
    let dashboardForm = await loadForm(
      router,
      routes.app.dashboard.index.href({ organizationId }),
      cookie,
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
      routes.app.dashboard.index.href({ organizationId }),
      readCookie(response),
    );
    assert.equal(gated.status, 303);
  });

  it("rejects sign out without a CSRF token", async (t) => {
    let router = await setup(t);
    let { cookie, organizationId } = await register(router, "ada@example.com");

    let response = await post(router, routes.logout.href(), {}, cookie);

    assert.equal(response.status, 403);
    // A clean authenticated session may re-issue its cookie, but the rejected
    // request must not clear it or revoke the server-side row.
    let setCookie = response.headers
      .getSetCookie()
      .find((header) => header.startsWith("__session="));
    assert.ok(
      !setCookie?.startsWith("__session=;"),
      "a rejected sign out must not clear the session cookie",
    );

    let gated = await get(
      router,
      routes.app.dashboard.index.href({ organizationId }),
      cookie,
    );
    assert.equal(gated.status, 200);
  });

  it("revokes the server-side session and clears the cookie on sign out", async (t) => {
    let router = await setup(t);
    let { cookie, organizationId } = await register(router, "ada@example.com");
    let dashboard = routes.app.dashboard.index.href({ organizationId });
    let form = await loadForm(router, dashboard, cookie);

    let response = await post(
      router,
      routes.logout.href(),
      { _csrf: form.token },
      form.cookie,
    );
    assert.equal(response.status, 303);

    let setCookie = response.headers
      .getSetCookie()
      .find((header) => header.startsWith("__session="));
    assert.ok(setCookie, "expected a __session cookie in the response");
    let cleared = setCookie.split(";", 1)[0];
    assert.equal(cleared, "__session=");

    let gated = await get(router, dashboard, cleared);
    assert.equal(gated.status, 303);
    assert.equal(gated.headers.get("Location"), routes.login.index.href());

    // A copy of the pre-logout cookie is no longer accepted because the row is
    // gone, not merely because the browser was told to clear it.
    let replayed = await get(router, dashboard, cookie);
    assert.equal(replayed.status, 303);
    assert.equal(replayed.headers.get("Location"), routes.login.index.href());
  });
});
