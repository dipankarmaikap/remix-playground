import type { RemixNode } from "remix/component";
import type { Database } from "remix/data-table";
import * as s from "remix/data-schema";
import type { Issue } from "remix/data-schema";
import { getCsrfToken } from "remix/middleware/csrf";
import { redirect } from "remix/response/redirect";
import { createController } from "remix/router";
import type { Session } from "remix/session";

import {
  createClient,
  DEFAULT_CLIENTS_LIMIT,
  deleteClient,
  findClient,
  listClients,
  updateClient,
} from "../../../data/clients.ts";
import type { AuthIdentity } from "../../../data/identity.ts";
import {
  requireAccount,
  requireOrganization,
} from "../../../middleware/authorization.ts";
import { routes } from "../../../routes.ts";
import { readText } from "../../../utils/form-data/read-text.ts";
import { NO_STORE } from "../../../utils/response-headers.ts";
import { readNotice } from "../../read-notice.ts";
import { shellProps } from "../shell.tsx";
import { ClientEditPage } from "./edit/page.tsx";
import { ClientsPage } from "./index/page.tsx";
import { ClientNewPage } from "./new/page.tsx";
import { clientForm } from "./schema.ts";

interface RenderContext {
  db: Database;
  session: Session;
  render: (node: RemixNode, init?: ResponseInit) => Response;
}

interface FormOptions {
  issues?: readonly Issue[];
  formError?: string;
  values?: { name: string; email: string };
  status?: number;
}

function clientsHref(organizationId: string) {
  return routes.app.clients.index.href({ organizationId });
}

async function renderClients<C extends RenderContext>(
  context: C,
  identity: AuthIdentity,
  csrfToken: string,
) {
  let limit = DEFAULT_CLIENTS_LIMIT;
  let rows = await listClients(context.db, identity.organization.id, {
    limit: limit + 1,
  });
  let truncated = rows.length > limit;
  let clients = truncated ? rows.slice(0, limit) : rows;

  return context.render(
    <ClientsPage
      {...shellProps(identity, csrfToken)}
      clients={clients}
      clientsTruncated={truncated}
      notice={readNotice(context.session)}
    />,
    { headers: NO_STORE },
  );
}

function renderNew<C extends RenderContext>(
  context: C,
  identity: AuthIdentity,
  csrfToken: string,
  options: FormOptions = {},
) {
  return context.render(
    <ClientNewPage
      {...shellProps(identity, csrfToken)}
      notice={readNotice(context.session)}
      issues={options.issues}
      formError={options.formError}
      values={options.values}
    />,
    { status: options.status, headers: NO_STORE },
  );
}

async function renderEdit<C extends RenderContext>(
  context: C,
  identity: AuthIdentity,
  csrfToken: string,
  clientId: string,
  options: FormOptions = {},
) {
  let organizationId = identity.organization.id;
  let client = await findClient(context.db, { organizationId, clientId });

  if (!client) {
    context.session.flash("notice", "That client is already gone.");
    return redirect(clientsHref(organizationId), {
      status: 303,
      headers: NO_STORE,
    });
  }

  return context.render(
    <ClientEditPage
      {...shellProps(identity, csrfToken)}
      client={client}
      notice={readNotice(context.session)}
      issues={options.issues}
      formError={options.formError}
      values={options.values}
    />,
    { status: options.status, headers: NO_STORE },
  );
}

export default createController(routes.app.clients, {
  middleware: [
    requireAccount("Sign in to manage clients."),
    requireOrganization("That organization isn't active."),
  ],
  actions: {
    index(context) {
      return renderClients(
        context,
        context.auth.identity,
        getCsrfToken(context),
      );
    },

    new(context) {
      return renderNew(context, context.auth.identity, getCsrfToken(context));
    },

    async create(context) {
      let identity = context.auth.identity;
      let parsed = s.parseSafe(clientForm, context.formData);
      // Keep what the user typed so one invalid field does not clear the rest.
      let values = {
        name: readText(context.formData, "name"),
        email: readText(context.formData, "email"),
      };

      if (!parsed.success) {
        return renderNew(context, identity, getCsrfToken(context), {
          values,
          issues: parsed.issues,
          status: 400,
        });
      }

      await createClient(context.db, {
        organizationId: identity.organization.id,
        ...parsed.value,
      });
      context.session.flash("notice", "Client added.");
      return redirect(clientsHref(identity.organization.id), {
        status: 303,
        headers: NO_STORE,
      });
    },

    edit(context) {
      return renderEdit(
        context,
        context.auth.identity,
        getCsrfToken(context),
        context.params.clientId,
      );
    },

    async update(context) {
      let identity = context.auth.identity;
      let parsed = s.parseSafe(clientForm, context.formData);
      let values = {
        name: readText(context.formData, "name"),
        email: readText(context.formData, "email"),
      };

      if (!parsed.success) {
        return renderEdit(
          context,
          identity,
          getCsrfToken(context),
          context.params.clientId,
          { values, issues: parsed.issues, status: 400 },
        );
      }

      let updated = await updateClient(context.db, {
        organizationId: identity.organization.id,
        clientId: context.params.clientId,
        ...parsed.value,
      });
      if (!updated) {
        context.session.flash("notice", "That client is already gone.");
        return redirect(clientsHref(identity.organization.id), {
          status: 303,
          headers: NO_STORE,
        });
      }

      context.session.flash("notice", "Client updated.");
      return redirect(clientsHref(identity.organization.id), {
        status: 303,
        headers: NO_STORE,
      });
    },

    async destroy(context) {
      let identity = context.auth.identity;
      let deleted = await deleteClient(context.db, {
        organizationId: identity.organization.id,
        clientId: context.params.clientId,
      });
      context.session.flash(
        "notice",
        deleted ? "Client removed." : "That client is already gone.",
      );
      return redirect(clientsHref(identity.organization.id), {
        status: 303,
        headers: NO_STORE,
      });
    },
  },
});
