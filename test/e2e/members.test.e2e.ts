import * as assert from "remix/assert";
import { createTestServer } from "remix/node-fetch-server/test";
import { describe, it } from "remix/test";

import { addMember } from "../../app/data/memberships.ts";
import { createUser } from "../../app/data/users.ts";
import { routes } from "../../app/routes.ts";
import { createTestRouter } from "../router.ts";

describe("members drawers", () => {
  it("keeps the menu, invite errors, and edit drawer usable", async (t) => {
    let router = await createTestRouter(t);
    let grace = await createUser(router.database, {
      name: "Grace Hopper",
      email: "grace@example.com",
      password: "correct-horse-battery-staple",
    });
    assert.ok(grace);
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
    await page.waitForURL(/\/app\/[^/]+\/dashboard$/);
    let match = new URL(page.url()).pathname.match(
      /^\/app\/([^/]+)\/dashboard$/,
    );
    assert.ok(match, "expected an org-scoped dashboard URL");
    let organizationId = match[1];

    await addMember(router.database, {
      userId: grace.id,
      organizationId,
      role: "member",
    });

    await page.goto(routes.app.settings.members.index.href({ organizationId }));
    await page.getByRole("row", { name: /Grace Hopper/ }).waitFor();
    let row = page.getByRole("row", { name: /Grace Hopper/ });
    let trigger = row.getByRole("button", { name: /Manage / });

    // A rejected invite keeps the drawer open and moves focus to the invalid
    // field instead of leaving it on <body>.
    await page.getByRole("button", { name: "Invite member" }).click();
    let inviteDrawer = page.getByRole("dialog", { name: "Invite member" });
    await inviteDrawer.getByLabel("Email").fill("new@example.com");
    // The Select only offers Admin/Member, so there is no real interaction that
    // can submit an invalid role; force the hidden input to exercise server validation.
    await page.evaluate(() => {
      let trigger = document.querySelector<HTMLButtonElement>("#invite-role");
      let input =
        trigger?.form?.querySelector<HTMLInputElement>('input[name="role"]');
      if (input) input.value = "owner";
    });
    await inviteDrawer
      .getByRole("button", { name: "Create invitation" })
      .click();
    await page.locator("#invite-role-error").waitFor();
    await page.waitForFunction(
      () => document.activeElement?.id === "invite-role",
    );
    await inviteDrawer.getByRole("button", { name: "Cancel" }).click();
    await inviteDrawer.waitFor({ state: "hidden" });

    // The dimmed backdrop is a real primitive: clicking it dismisses the drawer.
    await page.getByRole("button", { name: "Invite member" }).click();
    await inviteDrawer.waitFor();
    await page.mouse.click(8, 8);
    await inviteDrawer.waitFor({ state: "hidden" });

    // Keyboard opens enter the menu; Escape returns focus to the trigger.
    await trigger.focus();
    await trigger.press("Enter");
    await page.waitForFunction(
      () => document.activeElement?.getAttribute("role") === "menuitem",
    );
    await page.keyboard.press("Escape");
    await page.waitForFunction(
      (id) => document.activeElement?.id === id,
      await trigger.getAttribute("id"),
    );

    // The drawer renders inside the right-aligned actions cell, so it must
    // reset text alignment for its own content.
    await trigger.click();
    await row.getByRole("menuitem", { name: "Edit role" }).click();
    let editDrawer = page.getByRole("dialog", { name: "Edit role" });
    for (let element of [
      editDrawer.locator("h1"),
      editDrawer.locator('[id$="-role-label"]'),
    ]) {
      assert.equal(
        await element.evaluate((el) => getComputedStyle(el).textAlign),
        "start",
      );
    }

    // Closing returns focus to the row menu button, which is still visible.
    await editDrawer.getByRole("button", { name: "Cancel" }).click();
    await page.waitForFunction(
      (id) => document.activeElement?.id === id,
      await trigger.getAttribute("id"),
    );

    // Removing the member is two-step: menu opens a confirm dialog, then submit.
    await trigger.click();
    await row.getByRole("menuitem", { name: "Remove member" }).click();
    let removeDialog = page.getByRole("dialog", { name: "Remove member" });
    await removeDialog.waitFor();
    await removeDialog.getByRole("button", { name: "Remove member" }).click();
    await page.getByText("Member removed.").waitFor();
    assert.equal(
      await page.getByRole("row", { name: /Grace Hopper/ }).count(),
      0,
    );
  });
});
