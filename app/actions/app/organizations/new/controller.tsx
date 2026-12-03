import { completeAuth } from "remix/auth";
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
import { NewOrganizationPage } from "./page.tsx";
import { organizationForm } from "./schema.ts";

export default createController(routes.app.organizations.new, {
  middleware: [requireAccount("Sign in to manage organizations.")],
  actions: {
    index(context) {
      let identity = context.auth.identity;
      return context.render(
        <NewOrganizationPage
          {...shellProps(identity, getCsrfToken(context))}
        />,
        { headers: NO_STORE },
      );
    },

    async action(context) {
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
        routes.app.dashboard.index.href({ organizationId: organization.id }),
        { status: 303, headers: NO_STORE },
      );
    },
  },
});
