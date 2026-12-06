import * as assert from "remix/assert";
import { createTestServer } from "remix/node-fetch-server/test";
import { describe, it } from "remix/test";

import { createUser } from "../../app/data/users.ts";
import { routes } from "../../app/routes.ts";
import { createTestRouter } from "../router.ts";

describe("dashboard navigation", () => {
  it("moves between the dashboard and settings and signs out from the sidebar", async (t) => {
    let router = await createTestRouter(t);
    await createUser(router.database, {
      name: "Ada Lovelace",
      email: "ada@example.com",
      password: "correct-horse-battery-staple",
    });
    let page = await t.serve(await createTestServer(router.fetch));

    await page.goto(routes.login.index.href());
    await page.getByLabel("Email").fill("ada@example.com");
    await page.getByLabel("Password").fill("correct-horse-battery-staple");
    await page.getByRole("button", { name: "Sign in" }).click();
    await page.getByRole("heading", { name: "Dashboard" }).waitFor();
    // The streamed panel renders before the client commits the new URL.
    await page.waitForFunction(() =>
      /^\/app\/[^/]+\/dashboard$/.test(location.pathname),
    );

    let match = new URL(page.url()).pathname.match(
      /^\/app\/([^/]+)\/dashboard$/,
    );
    assert.ok(match, "expected an org-scoped dashboard URL");
    let organizationId = match[1];

    let sidebar = page.getByRole("navigation", { name: "Primary" });
    assert.equal(
      await sidebar
        .getByRole("link", { name: "Dashboard" })
        .getAttribute("aria-current"),
      "page",
    );

    await sidebar.getByRole("link", { name: "Settings" }).click();
    await page.getByRole("heading", { name: "Settings" }).waitFor();
    assert.equal(
      new URL(page.url()).pathname,
      routes.app.settings.profile.index.href({ organizationId }),
    );
    assert.equal(
      await sidebar
        .getByRole("link", { name: "Settings" })
        .getAttribute("aria-current"),
      "page",
    );

    await sidebar.getByRole("link", { name: "Dashboard" }).click();
    await page.getByRole("heading", { name: "Dashboard" }).waitFor();
    assert.equal(
      new URL(page.url()).pathname,
      routes.app.dashboard.index.href({ organizationId }),
    );

    await page.getByRole("button", { name: "Sign out" }).click();
    await page.getByRole("heading", { name: "Remix Playground" }).waitFor();
    assert.equal(new URL(page.url()).pathname, routes.home.href());
  });
});
