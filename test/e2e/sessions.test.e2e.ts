import * as assert from "remix/assert";
import { createTestServer } from "remix/node-fetch-server/test";
import { describe, it } from "remix/test";

import { createUser } from "../../app/data/users.ts";
import { routes } from "../../app/routes.ts";
import { createTestRouter } from "../router.ts";

describe("session security journey", () => {
  it("signs out other devices from a second browser", async (t) => {
    let router = await createTestRouter(t);
    let user = await createUser(router.database, {
      name: "Ada Lovelace",
      email: "ada@example.com",
      password: "correct-horse-battery-staple",
    });
    assert.ok(user);

    let server = await createTestServer(router.fetch);
    let pageA = await t.serve(server);

    let browser = pageA.context().browser();
    assert.ok(browser, "expected a Playwright browser");
    let contextB = await browser.newContext({ baseURL: server.baseUrl });
    t.after(() => contextB.close());
    let pageB = await contextB.newPage();

    async function signIn(page: typeof pageA): Promise<string> {
      await page.goto(routes.login.index.href());
      await page.getByLabel("Email").fill("ada@example.com");
      await page.getByLabel("Password").fill("correct-horse-battery-staple");
      await page.getByRole("button", { name: "Sign in" }).click();
      await page.getByRole("heading", { name: "Dashboard" }).waitFor();
      await page.waitForURL(/\/app\/[^/]+\/dashboard$/);

      let match = new URL(page.url()).pathname.match(
        /^\/app\/([^/]+)\/dashboard$/,
      );
      assert.ok(match, "expected an org-scoped dashboard URL");
      return match[1];
    }

    let organizationId = await signIn(pageA);
    await signIn(pageB);

    let securityPath = routes.app.settings.security.sessions.index.href({
      organizationId,
    });
    await pageA.goto(securityPath);
    await pageA.getByText("This device").waitFor();
    await pageA.getByRole("button", { name: "Sign out other devices" }).click();
    await pageA.getByText("Signed out 1 other session.").waitFor();

    // The second browser's server-side row is gone, so its next request lands
    // on the sign-in page even though it still holds its old cookie.
    await pageB.goto(routes.app.dashboard.index.href({ organizationId }));
    await pageB.getByRole("heading", { name: "Sign in" }).waitFor();
    assert.equal(new URL(pageB.url()).pathname, routes.login.index.href());

    // The browser that initiated the revoke is still signed in.
    await pageA.goto(securityPath);
    await pageA.getByRole("heading", { name: "Settings" }).waitFor();
    await pageA.getByText("This device").waitFor();
  });
});
