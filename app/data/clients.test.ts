import * as assert from "remix/assert";
import type { TestContext } from "remix/test";
import { describe, it } from "remix/test";

import { createTestDatabase } from "../../test/database.ts";
import {
  createClient,
  deleteClient,
  findClient,
  listClients,
  updateClient,
} from "./clients.ts";
import {
  createOrganizationWithOwner,
  findOrganizationsForUser,
} from "./organizations.ts";
import { createUser } from "./users.ts";

const password = "correct-horse-battery-staple";

async function seededAccount(t: TestContext) {
  let db = await createTestDatabase(t);
  let user = await createUser(db, {
    name: "Ada Lovelace",
    email: "ada@example.com",
    password,
  });
  assert.ok(user);
  let [organization] = await findOrganizationsForUser(db, user.id);
  return { db, user, organization };
}

describe("clients", () => {
  it("creates and lists clients for an organization", async (t) => {
    let { db, organization } = await seededAccount(t);

    assert.equal((await listClients(db, organization.id)).length, 0);

    await createClient(db, {
      organizationId: organization.id,
      name: "Analytical Engines",
      email: "hello@analytical.example",
    });
    await createClient(db, {
      organizationId: organization.id,
      name: "Difference Machines",
      email: "team@difference.example",
    });

    let clients = await listClients(db, organization.id);
    assert.deepEqual(
      clients.map((client) => client.name),
      ["Analytical Engines", "Difference Machines"],
    );
    assert.equal(clients[0].organization_id, organization.id);
  });

  it("keeps clients isolated per organization", async (t) => {
    let { db, user, organization } = await seededAccount(t);
    let other = await createOrganizationWithOwner(db, {
      name: "Other workspace",
      ownerId: user.id,
    });

    let personal = await createClient(db, {
      organizationId: organization.id,
      name: "Personal client",
      email: "personal@example.com",
    });
    await createClient(db, {
      organizationId: other.id,
      name: "Other client",
      email: "other@example.com",
    });

    assert.deepEqual(
      (await listClients(db, organization.id)).map((client) => client.name),
      ["Personal client"],
    );
    assert.deepEqual(
      (await listClients(db, other.id)).map((client) => client.name),
      ["Other client"],
    );

    // A mismatched organization cannot delete another tenant's row.
    assert.equal(
      await deleteClient(db, {
        organizationId: other.id,
        clientId: personal.id,
      }),
      false,
    );
    assert.equal((await listClients(db, organization.id)).length, 1);

    assert.equal(
      await deleteClient(db, {
        organizationId: organization.id,
        clientId: personal.id,
      }),
      true,
    );
    assert.equal((await listClients(db, organization.id)).length, 0);
  });

  it("updates a client only within its organization", async (t) => {
    let { db, user, organization } = await seededAccount(t);
    let other = await createOrganizationWithOwner(db, {
      name: "Other workspace",
      ownerId: user.id,
    });
    let client = await createClient(db, {
      organizationId: organization.id,
      name: "Original name",
      email: "original@example.com",
    });

    assert.equal(
      await updateClient(db, {
        organizationId: other.id,
        clientId: client.id,
        name: "Hijacked",
        email: "hijacked@example.com",
      }),
      false,
    );
    let untouched = await findClient(db, {
      organizationId: organization.id,
      clientId: client.id,
    });
    assert.equal(untouched?.name, "Original name");

    assert.equal(
      await updateClient(db, {
        organizationId: organization.id,
        clientId: client.id,
        name: "Renamed",
        email: "renamed@example.com",
      }),
      true,
    );
    let updated = await findClient(db, {
      organizationId: organization.id,
      clientId: client.id,
    });
    assert.equal(updated?.name, "Renamed");
    assert.equal(updated?.email, "renamed@example.com");
  });
});
