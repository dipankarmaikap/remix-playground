import * as assert from "remix/assert";
import { createTestServer } from "remix/node-fetch-server/test";
import { describe, it } from "remix/test";

import { routes } from "../../app/routes.ts";
import { createTestRouter } from "../router.ts";

describe("registration journey", () => {
  it("registers an account and lands on the signed-in dashboard", async (t) => {
    let router = await createTestRouter(t);
    let page = await t.serve(await createTestServer(router.fetch));

    await page.goto(routes.register.index.href());
    await page.getByLabel("Name").fill("Ada Lovelace");
    await page.getByLabel("Email").fill("ada@example.com");
    await page.getByLabel("Password").fill("correct-horse-battery-staple");
    await page.getByRole("button", { name: "Create account" }).click();

    await page.getByRole("heading", { name: "Dashboard" }).waitFor();
    // The streamed panel renders before the client commits the new URL.
    await page.waitForFunction(() =>
      /^\/app\/[^/]+\/dashboard$/.test(location.pathname),
    );
    assert.match(new URL(page.url()).pathname, /^\/app\/[^/]+\/dashboard$/);
    await page.getByRole("main").getByText("ada@example.com").waitFor();
  });
});
