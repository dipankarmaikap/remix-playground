import * as assert from "remix/assert";
import { createTestServer } from "remix/node-fetch-server/test";
import { describe, it } from "remix/test";

import { routes } from "../../app/routes.ts";
import { createTestRouter } from "../router.ts";

describe("organization journey", () => {
  it("creates a workspace, invites a member, and switches organizations", async (t) => {
    let router = await createTestRouter(t);
    let page = await t.serve(await createTestServer(router.fetch));

    // 1. Registration creates a personal organization owned by the user.
    await page.goto(routes.register.index.href());
    await page.getByLabel("Name").fill("Ada Lovelace");
    await page.getByLabel("Email").fill("ada@example.com");
    await page.getByLabel("Password").fill("correct-horse-battery-staple");
    await page.getByRole("button", { name: "Create account" }).click();
    await page.getByRole("heading", { name: "Dashboard" }).waitFor();
    assert.match(
      await page.getByRole("main").innerText(),
      /Ada Lovelace's workspace/,
    );

    // 2. The owner invites a new member and gets a shareable link.
    await page
      .getByRole("navigation", { name: "Primary" })
      .getByRole("link", { name: "Settings" })
      .click();
    await page.getByRole("heading", { name: "Settings" }).waitFor();
    await page
      .getByRole("navigation", { name: "Settings" })
      .getByRole("link", { name: "Members" })
      .click();
    await page.getByRole("heading", { name: "Members", exact: true }).waitFor();
    await page.getByRole("button", { name: "Invite member" }).click();
    let inviteDrawer = page.getByRole("dialog", { name: "Invite member" });
    await inviteDrawer.getByLabel("Email").fill("grace@example.com");
    await inviteDrawer.getByRole("combobox", { name: /Role/ }).click();
    await inviteDrawer.getByRole("option", { name: "Member" }).click();
    await inviteDrawer.getByRole("button", { name: "Send invitation" }).click();
    await page.getByRole("heading", { name: "Invitation link" }).waitFor();
    let inviteLink = await page
      .getByRole("link", { name: /\/invitations\// })
      .getAttribute("href");
    assert.ok(inviteLink, "expected the generated invitation link");

    // 3. The invitee signs up from the link, then accepts from the same URL.
    await page.getByRole("button", { name: "Sign out" }).click();
    await page.goto(inviteLink);
    await page.getByRole("heading", { name: "You're invited" }).waitFor();
    await page.getByRole("link", { name: "Create account" }).click();
    await page.getByLabel("Name").fill("Grace Hopper");
    await page.getByLabel("Email").fill("grace@example.com");
    await page.getByLabel("Password").fill("correct-horse-battery-staple");
    await page.getByRole("button", { name: "Create account" }).click();
    await page.getByRole("heading", { name: "Join an organization" }).waitFor();
    await page.getByRole("button", { name: "Accept invitation" }).click();
    await page.getByRole("heading", { name: "Dashboard" }).waitFor();
    assert.match(
      await page.getByRole("main").innerText(),
      /Ada Lovelace's workspace/,
    );

    // 4. The invitee can switch to their own personal organization.
    await page.getByRole("link", { name: "Organizations" }).click();
    await page.getByRole("heading", { name: "Organizations" }).waitFor();
    await page.getByRole("combobox", { name: /Switch organization/ }).click();
    await page
      .getByRole("option", { name: "Grace Hopper's workspace" })
      .click();
    await page.getByRole("heading", { name: "Dashboard" }).waitFor();
    assert.match(
      await page.getByRole("main").innerText(),
      /Grace Hopper's workspace/,
    );

    // 4b. The sidebar menu opens a drawer that creates and activates an org.
    await page.getByRole("combobox", { name: /Switch organization/ }).click();
    await page.getByRole("button", { name: "New organization" }).click();
    await page.getByRole("dialog", { name: "New organization" }).waitFor();
    await page.waitForFunction(
      () =>
        document
          .getElementById("active-organization")
          ?.getAttribute("aria-expanded") === "false",
    );
    await page.getByLabel("Name").fill("Compiler Lab");
    await page.getByRole("button", { name: "Create organization" }).click();
    await page.getByRole("main").getByText("Created Compiler Lab.").waitFor();
    await page.getByRole("dialog").waitFor({ state: "hidden" });
    assert.match(await page.getByRole("main").innerText(), /Compiler Lab/);

    // 5. The owner still sees the accepted member in the original workspace.
    await page.getByRole("button", { name: "Sign out" }).click();
    await page.goto(routes.login.index.href());
    await page.getByLabel("Email").fill("ada@example.com");
    await page.getByLabel("Password").fill("correct-horse-battery-staple");
    await page.getByRole("button", { name: "Sign in" }).click();
    await page.getByRole("heading", { name: "Dashboard" }).waitFor();
    await page
      .getByRole("navigation", { name: "Primary" })
      .getByRole("link", { name: "Settings" })
      .click();
    await page.getByRole("heading", { name: "Settings" }).waitFor();
    await page
      .getByRole("navigation", { name: "Settings" })
      .getByRole("link", { name: "Members" })
      .click();
    await page.getByRole("row", { name: /Grace Hopper/ }).waitFor();
    assert.match(
      await page.getByRole("row", { name: /Grace Hopper/ }).innerText(),
      /grace@example.com/,
    );

    // 6. The owner edits the member's role from the row menu drawer.
    await page.waitForLoadState("networkidle");
    let memberRow = page.getByRole("row", { name: /Grace Hopper/ });
    await memberRow.getByRole("button", { name: /Manage / }).click();
    await memberRow.getByRole("menuitem", { name: "Edit role" }).click();
    let editDrawer = page.getByRole("dialog", { name: "Edit role" });
    await editDrawer.getByRole("combobox", { name: /Role/ }).click();
    await editDrawer.getByRole("option", { name: "Admin" }).click();
    await editDrawer.getByRole("button", { name: "Save role" }).click();
    await page.getByText("Member role updated.").waitFor();
    assert.match(await memberRow.innerText(), /Admin/);
  });
});
