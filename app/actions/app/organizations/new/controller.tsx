import * as s from "remix/data-schema";
import { getCsrfToken } from "remix/middleware/csrf";
import { redirect } from "remix/response/redirect";
import { createController } from "remix/router";

import { createOrganizationWithOwner } from "../../../../data/organizations.ts";
import { requireAccount } from "../../../../middleware/authorization.ts";
import { routes } from "../../../../routes.ts";
import { readText } from "../../../../utils/form-data/read-text.ts";
import { NO_STORE } from "../../../../utils/response-headers.ts";
import { shellProps } from "../../shell.tsx";
import { OrganizationsPage } from "../page.tsx";
import { organizationForm } from "./schema.ts";

// Creation happens in a drawer owned by the sidebar (see the organization
// switcher), so there is no dedicated page. The GET renders the organizations
// page with that drawer open, which also gives direct links a usable entry
// point and keeps the form's CSRF token available.
export default createController(routes.app.organizations.new, {
  middleware: [requireAccount("Sign in to manage organizations.")],
  actions: {
    index(context) {
      let identity = context.auth.identity;
      return context.render(
        <OrganizationsPage
          {...shellProps(identity, getCsrfToken(context))}
          createOrganizationDrawer={{}}
        />,
        { headers: NO_STORE },
      );
    },

    async action(context) {
      let identity = context.auth.identity;
      let parsed = s.parseSafe(organizationForm, context.formData);

      if (!parsed.success) {
        let nameIssue = parsed.issues.find(
          (issue) => issue.path?.[0] === "name",
        );
        return context.render(
          <OrganizationsPage
            {...shellProps(identity, getCsrfToken(context))}
            createOrganizationDrawer={{
              name: readText(context.formData, "name"),
              nameError: nameIssue?.message,
            }}
          />,
          { status: 400, headers: NO_STORE },
        );
      }

      let organization = await createOrganizationWithOwner(context.db, {
        name: parsed.value.name,
        ownerId: identity.id,
      });
      // The account is already signed in; creating a workspace only changes the
      // active organization, so the session id is not rotated.
      let session = context.session;
      session.set("auth", {
        userId: identity.id,
        organizationId: organization.id,
      });
      session.flash("notice", `Created ${organization.name}.`);
      return redirect(
        routes.app.dashboard.index.href({ organizationId: organization.id }),
        { status: 303, headers: NO_STORE },
      );
    },
  },
});
