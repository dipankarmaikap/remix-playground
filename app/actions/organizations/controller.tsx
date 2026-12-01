import { completeAuth } from "remix/auth";
import * as s from "remix/data-schema";
import { getCsrfToken } from "remix/middleware/csrf";
import { redirect } from "remix/response/redirect";
import { createController } from "remix/router";
import { Session } from "remix/session";

import { findMembership } from "../../data/memberships.ts";
import { createOrganizationWithOwner } from "../../data/organizations.ts";
import { requireAccount } from "../../middleware/authorization.ts";
import { routes } from "../../routes.ts";
import { readText } from "../../utils/form-data/read-text.ts";
import { NO_STORE } from "../../utils/response-headers.ts";
import { shellProps } from "../app-shell.tsx";
import { organizationForm } from "../settings/schema.ts";
import { NewOrganizationPage, OrganizationsPage } from "./page.tsx";

function readNotice(session: Session): string | undefined {
  let value = session.get("notice");
  return typeof value === "string" ? value : undefined;
}

export default createController(routes.app.organizations, {
  middleware: [requireAccount("Sign in to manage organizations.")],
  actions: {
    async index(context) {
      let identity = context.auth.identity;
      return context.render(
        <OrganizationsPage
          {...shellProps(identity, getCsrfToken(context))}
          notice={readNotice(context.session)}
        />,
        { headers: NO_STORE },
      );
    },

    newIndex(context) {
      let identity = context.auth.identity;
      return context.render(
        <NewOrganizationPage
          {...shellProps(identity, getCsrfToken(context))}
        />,
        { headers: NO_STORE },
      );
    },

    async newAction(context) {
      let identity = context.auth.identity;
      let parsed = s.parseSafe(organizationForm, context.formData);

      if (!parsed.success) {
        return context.render(
          <NewOrganizationPage
            {...shellProps(identity, getCsrfToken(context))}
            values={{ name: readText(context.formData, "name") }}
            issues={parsed.issues}
          />,
          { status: 400, headers: NO_STORE },
        );
      }

      let organization = await createOrganizationWithOwner(context.db, {
        name: parsed.value.name,
        ownerId: identity.id,
      });
      let session = completeAuth(context);
      session.set("auth", {
        userId: identity.id,
        organizationId: organization.id,
      });
      session.flash("notice", `Created ${organization.name}.`);
      return redirect(
        routes.app.dashboard.href({ organizationId: organization.id }),
        { status: 303, headers: NO_STORE },
      );
    },

    async switch(context) {
      let identity = context.auth.identity;
      let organizationId = readText(context.formData, "organizationId");
      let membership = await findMembership(
        context.db,
        identity.id,
        organizationId,
      );

      if (!membership) {
        context.session.flash(
          "notice",
          "You are not a member of that organization.",
        );
        return redirect(routes.app.organizations.index.href(), {
          status: 303,
          headers: NO_STORE,
        });
      }

      let organization = identity.organizations.find(
        (item) => item.id === organizationId,
      );
      let session = completeAuth(context);
      session.set("auth", { userId: identity.id, organizationId });
      session.flash(
        "notice",
        `Switched to ${organization?.name ?? "organization"}.`,
      );
      return redirect(routes.app.dashboard.href({ organizationId }), {
        status: 303,
        headers: NO_STORE,
      });
    },
  },
});
