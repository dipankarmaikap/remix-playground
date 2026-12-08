import { randomUUID } from "node:crypto";
import type { Database } from "remix/data-table";

import { clients, type Client } from "./tables.ts";

export const DEFAULT_CLIENTS_LIMIT = 100;

export interface CreateClientInput {
  organizationId: string;
  name: string;
  email: string;
}

export async function createClient(
  db: Database,
  input: CreateClientInput,
): Promise<Client> {
  let client: Client = {
    id: randomUUID(),
    organization_id: input.organizationId,
    name: input.name,
    email: input.email,
    created_at: new Date().toISOString(),
  };

  await db.create(clients, client);
  return client;
}

export async function listClients(
  db: Database,
  organizationId: string,
  options: { limit?: number } = {},
): Promise<Client[]> {
  return db
    .query(clients)
    .where({ organization_id: organizationId })
    .orderBy(clients.created_at, "asc")
    .limit(options.limit ?? DEFAULT_CLIENTS_LIMIT)
    .all();
}

/** Look up one client only when it belongs to the organization in the URL. */
export async function findClient(
  db: Database,
  input: { organizationId: string; clientId: string },
): Promise<Client | undefined> {
  return (
    (await db.findOne(clients, {
      where: {
        id: input.clientId,
        organization_id: input.organizationId,
      },
    })) ?? undefined
  );
}

/** Update only when the client belongs to the organization in the URL. */
export async function updateClient(
  db: Database,
  input: {
    organizationId: string;
    clientId: string;
    name: string;
    email: string;
  },
): Promise<boolean> {
  let result = await db.updateMany(
    clients,
    { name: input.name, email: input.email },
    {
      where: {
        id: input.clientId,
        organization_id: input.organizationId,
      },
    },
  );
  return result.affectedRows > 0;
}

/**
 * Delete only when the client belongs to the organization in the URL. The
 * predicate lives in SQL so a guessed id cannot cross the tenancy boundary.
 */
export async function deleteClient(
  db: Database,
  input: { organizationId: string; clientId: string },
): Promise<boolean> {
  let result = await db.deleteMany(clients, {
    where: {
      id: input.clientId,
      organization_id: input.organizationId,
    },
  });
  return result.affectedRows > 0;
}
