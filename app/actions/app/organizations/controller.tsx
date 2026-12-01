import { completeAuth } from "remix/auth";
import { getCsrfToken } from "remix/middleware/csrf";
import { redirect } from "remix/response/redirect";
import { createController } from "remix/router";

import { findMembership } from "../../../data/memberships.ts";
import { requireAccount } from "../../../middleware/authorization.ts";
import { routes } from "../../../routes.ts";
import { readText } from "../../../utils/form-data/read-text.ts";
import { NO_STORE } from "../../../utils/response-headers.ts";
import { readNotice } from "../../read-notice.ts";
import { shellProps } from "../shell.tsx";
import { OrganizationsPage } from "./page.tsx";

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
      return redirect(routes.app.dashboard.index.href({ organizationId }), {
        status: 303,
        headers: NO_STORE,
      });
    },
  },
});
