import * as assert from "remix/assert";
import { describe, it } from "remix/test";

import {
  get,
  loadForm,
  post,
  setup,
  signUp,
  type TestRouter,
} from "../../../../test/utils.ts";
import {
  createClient,
  findClient,
  listClients,
} from "../../../data/clients.ts";
import { createOrganizationWithOwner } from "../../../data/organizations.ts";
import { routes } from "../../../routes.ts";

function clientsHref(organizationId: string) {
  return routes.app.clients.index.href({ organizationId });
}

async function clientsForm(
  router: TestRouter,
  organizationId: string,
  cookie: string,
) {
  return loadForm(
    router,
    routes.app.clients.new.href({ organizationId }),
    cookie,
  );
}

describe("client routes", () => {
  it("redirects signed-out visitors to sign in", async (t) => {
    let router = await setup(t);
    let response = await get(
      router,
      clientsHref("00000000-0000-4000-8000-000000000000"),
    );

    assert.equal(response.status, 303);
    assert.equal(response.headers.get("Location"), routes.login.index.href());
  });

  it("lists nothing but an empty state before the first client", async (t) => {
    let router = await setup(t);
    let account = await signUp(router, "owner@example.com");

    let response = await get(
      router,
      clientsHref(account.organizationId),
      account.cookie,
    );
    let html = await response.text();

    assert.equal(response.status, 200);
    assert.match(html, /No clients yet\./);
    assert.doesNotMatch(
      html,
      new RegExp(
        `action="${routes.app.clients.create.href({
          organizationId: account.organizationId,
        })}"`,
      ),
      "the list page should not carry the create form",
    );
    assert.match(
      html,
      new RegExp(
        `href="${routes.app.clients.new.href({
          organizationId: account.organizationId,
        })}"`,
      ),
    );
  });

  it("renders the new client page with the create form", async (t) => {
    let router = await setup(t);
    let account = await signUp(router, "owner@example.com");

    let response = await get(
      router,
      routes.app.clients.new.href({ organizationId: account.organizationId }),
      account.cookie,
    );
    let html = await response.text();

    assert.equal(response.status, 200);
    assert.match(html, /<h1[^>]*>New client<\/h1>/);
    assert.match(
      html,
      new RegExp(
        `action="${routes.app.clients.create.href({
          organizationId: account.organizationId,
        })}"`,
      ),
    );
    assert.match(html, /name="name"/);
    assert.match(html, /name="email"/);
  });

  it("adds a client and lists it", async (t) => {
    let router = await setup(t);
    let account = await signUp(router, "owner@example.com");
    let form = await clientsForm(
      router,
      account.organizationId,
      account.cookie,
    );

    let response = await post(
      router,
      routes.app.clients.create.href({
        organizationId: account.organizationId,
      }),
      {
        _csrf: form.token,
        name: "Analytical Engines",
        email: "hello@analytical.example",
      },
      form.cookie,
    );

    assert.equal(response.status, 303);
    assert.equal(
      response.headers.get("Location"),
      clientsHref(account.organizationId),
    );

    let page = await get(
      router,
      clientsHref(account.organizationId),
      account.cookie,
    );
    let html = await page.text();
    assert.equal(page.status, 200);
    assert.match(html, /Analytical Engines/);
    assert.match(html, /hello@analytical\.example/);
    assert.match(
      html,
      new RegExp(
        `href="${routes.app.clients.new.href({
          organizationId: account.organizationId,
        })}"`,
      ),
      "the list should link to the new client page",
    );

    let clients = await listClients(router.database, account.organizationId);
    assert.equal(clients.length, 1);
  });

  it("preserves typed values and shows both field issues", async (t) => {
    let router = await setup(t);
    let account = await signUp(router, "owner@example.com");
    let form = await clientsForm(
      router,
      account.organizationId,
      account.cookie,
    );

    let response = await post(
      router,
      routes.app.clients.create.href({
        organizationId: account.organizationId,
      }),
      { _csrf: form.token, name: "   ", email: "not-an-email" },
      form.cookie,
    );
    let html = await response.text();

    assert.equal(response.status, 400);
    assert.match(html, /id="client-name-error"[^>]*>Enter a name</);
    assert.match(html, /id="client-email-error"[^>]*>Expected valid email</);
    assert.match(html, /value="not-an-email"/);
    assert.equal(
      (await listClients(router.database, account.organizationId)).length,
      0,
    );
  });

  it("edits a client and preserves typed values on an invalid update", async (t) => {
    let router = await setup(t);
    let account = await signUp(router, "owner@example.com");
    let client = await createClient(router.database, {
      organizationId: account.organizationId,
      name: "Analytical Engines",
      email: "hello@analytical.example",
    });
    let updatePath = routes.app.clients.update.href({
      organizationId: account.organizationId,
      clientId: client.id,
    });
    let editPath = routes.app.clients.edit.href({
      organizationId: account.organizationId,
      clientId: client.id,
    });

    let editPage = await get(router, editPath, account.cookie);
    let editHtml = await editPage.text();
    assert.equal(editPage.status, 200);
    assert.match(editHtml, /value="Analytical Engines"/);
    assert.match(editHtml, /value="hello@analytical\.example"/);
    assert.match(editHtml, /name="_method" value="PUT"/);

    let form = await loadForm(router, editPath, account.cookie);
    let invalid = await post(
      router,
      updatePath,
      {
        _csrf: form.token,
        _method: "PUT",
        name: "   ",
        email: "not-an-email",
      },
      form.cookie,
    );
    let invalidHtml = await invalid.text();
    assert.equal(invalid.status, 400);
    assert.match(invalidHtml, /id="client-name-error"[^>]*>Enter a name</);
    assert.match(invalidHtml, /value="not-an-email"/);
    assert.equal(
      (
        await findClient(router.database, {
          organizationId: account.organizationId,
          clientId: client.id,
        })
      )?.name,
      "Analytical Engines",
    );

    let updated = await post(
      router,
      updatePath,
      {
        _csrf: form.token,
        _method: "PUT",
        name: "Renamed client",
        email: "renamed@example.com",
      },
      form.cookie,
    );
    assert.equal(updated.status, 303);
    assert.equal(
      updated.headers.get("Location"),
      clientsHref(account.organizationId),
    );

    let saved = await findClient(router.database, {
      organizationId: account.organizationId,
      clientId: client.id,
    });
    assert.equal(saved?.name, "Renamed client");
    assert.equal(saved?.email, "renamed@example.com");

    let page = await get(
      router,
      clientsHref(account.organizationId),
      form.cookie,
    );
    assert.match(await page.text(), /Renamed client/);
  });

  it("does not edit or update clients across organizations", async (t) => {
    let router = await setup(t);
    let account = await signUp(router, "owner@example.com");
    let second = await createOrganizationWithOwner(router.database, {
      name: "Second workspace",
      ownerId: account.userId,
    });
    let foreign = await createClient(router.database, {
      organizationId: second.id,
      name: "Second workspace client",
      email: "client@second.example",
    });
    let form = await clientsForm(
      router,
      account.organizationId,
      account.cookie,
    );
    let editPath = routes.app.clients.edit.href({
      organizationId: account.organizationId,
      clientId: foreign.id,
    });

    let edit = await get(router, editPath, account.cookie);
    assert.equal(edit.status, 303);
    assert.equal(
      edit.headers.get("Location"),
      clientsHref(account.organizationId),
    );

    let update = await post(
      router,
      routes.app.clients.update.href({
        organizationId: account.organizationId,
        clientId: foreign.id,
      }),
      {
        _csrf: form.token,
        _method: "PUT",
        name: "Hijacked",
        email: "hijacked@example.com",
      },
      form.cookie,
    );
    assert.equal(update.status, 303);

    let untouched = await findClient(router.database, {
      organizationId: second.id,
      clientId: foreign.id,
    });
    assert.equal(untouched?.name, "Second workspace client");
  });

  it("removes a client and reports an unknown id", async (t) => {
    let router = await setup(t);
    let account = await signUp(router, "owner@example.com");
    let client = await createClient(router.database, {
      organizationId: account.organizationId,
      name: "Analytical Engines",
      email: "hello@analytical.example",
    });
    let form = await clientsForm(
      router,
      account.organizationId,
      account.cookie,
    );

    let response = await post(
      router,
      routes.app.clients.destroy.href({
        organizationId: account.organizationId,
        clientId: client.id,
      }),
      { _csrf: form.token, _method: "DELETE" },
      form.cookie,
    );
    assert.equal(response.status, 303);
    assert.equal(
      (await listClients(router.database, account.organizationId)).length,
      0,
    );

    let missing = await post(
      router,
      routes.app.clients.destroy.href({
        organizationId: account.organizationId,
        clientId: client.id,
      }),
      { _csrf: form.token, _method: "DELETE" },
      form.cookie,
    );
    let page = await get(
      router,
      clientsHref(account.organizationId),
      form.cookie,
    );
    assert.equal(missing.status, 303);
    assert.match(await page.text(), /That client is already gone\./);
  });

  it("does not leak or delete clients across organizations", async (t) => {
    let router = await setup(t);
    let account = await signUp(router, "owner@example.com");
    let second = await createOrganizationWithOwner(router.database, {
      name: "Second workspace",
      ownerId: account.userId,
    });
    let form = await clientsForm(
      router,
      account.organizationId,
      account.cookie,
    );

    let created = await post(
      router,
      routes.app.clients.create.href({ organizationId: second.id }),
      {
        _csrf: form.token,
        name: "Second workspace client",
        email: "client@second.example",
      },
      form.cookie,
    );
    assert.equal(created.status, 303);
    assert.equal(created.headers.get("Location"), clientsHref(second.id));

    let firstPage = await get(
      router,
      clientsHref(account.organizationId),
      account.cookie,
    );
    assert.doesNotMatch(
      await firstPage.text(),
      /Second workspace client/,
      "another organization's client must not appear",
    );

    let secondPage = await get(router, clientsHref(second.id), account.cookie);
    assert.match(await secondPage.text(), /Second workspace client/);

    let [client] = await listClients(router.database, second.id);
    let foreignDelete = await post(
      router,
      routes.app.clients.destroy.href({
        organizationId: account.organizationId,
        clientId: client.id,
      }),
      { _csrf: form.token, _method: "DELETE" },
      form.cookie,
    );
    assert.equal(foreignDelete.status, 303);
    assert.equal(
      (await listClients(router.database, second.id)).length,
      1,
      "a mismatched organization must not delete the row",
    );
  });
});
