import * as assert from "remix/assert";
import { createTestServer } from "remix/node-fetch-server/test";
import { describe, it } from "remix/test";

import { createUser } from "../../app/data/users.ts";
import { routes } from "../../app/routes.ts";
import { createTestRouter } from "../router.ts";

describe("login journey", () => {
  it("hydrates the password visibility toggle", async (t) => {
    let router = await createTestRouter(t);
    let page = await t.serve(await createTestServer(router.fetch));

    await page.goto(routes.login.index.href());

    let password = page.getByLabel("Password");
    let toggle = page.getByRole("button", { name: "Show password" });
    assert.equal(await password.getAttribute("type"), "password");

    await toggle.click();
    assert.equal(await password.getAttribute("type"), "text");
    assert.equal(
      await page
        .getByRole("button", { name: "Hide password" })
        .getAttribute("aria-pressed"),
      "true",
    );

    await page.getByRole("button", { name: "Hide password" }).click();
    assert.equal(await password.getAttribute("type"), "password");
    assert.equal(await toggle.getAttribute("aria-pressed"), "false");
  });

  it("signs in with valid credentials and lands on the dashboard", async (t) => {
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
    assert.match(new URL(page.url()).pathname, /^\/app\/[^/]+\/dashboard$/);
    await page.getByRole("main").getByText("ada@example.com").waitFor();
  });

  it("shows a generic error for a wrong password and keeps the dashboard protected", async (t) => {
    let router = await createTestRouter(t);
    await createUser(router.database, {
      name: "Ada Lovelace",
      email: "ada@example.com",
      password: "correct-horse-battery-staple",
    });
    let page = await t.serve(await createTestServer(router.fetch));

    await page.goto(routes.login.index.href());
    await page.getByLabel("Email").fill("ada@example.com");
    await page.getByLabel("Password").fill("not-the-password");
    await page.getByRole("button", { name: "Sign in" }).click();

    await page.getByRole("alert").waitFor();
    assert.match(
      await page.getByRole("alert").innerText(),
      /That email and password don.t match\./,
    );
    assert.equal(new URL(page.url()).pathname, routes.login.index.href());

    await page.goto(routes.app.index.href());
    await page.getByRole("heading", { name: "Sign in" }).waitFor();
    assert.equal(new URL(page.url()).pathname, routes.login.index.href());
    await page.getByText("Sign in to view your dashboard.").waitFor();
  });
});
