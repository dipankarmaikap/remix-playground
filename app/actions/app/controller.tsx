import { getCsrfToken } from "remix/middleware/csrf";
import { redirect } from "remix/response/redirect";
import { createController } from "remix/router";

import {
  requireAccount,
  requireOrganization,
} from "../../middleware/authorization.ts";
import { routes } from "../../routes.ts";
import { NO_STORE } from "../../utils/response-headers.ts";
import { shellProps } from "../app-shell.tsx";
import { DashboardPage } from "./page.tsx";

export default createController(routes.app, {
  middleware: [
    requireAccount("Sign in to view your dashboard."),
    requireOrganization("That organization isn't active."),
  ],
  actions: {
    index(context) {
      let identity = context.auth.identity;
      return redirect(
        routes.app.dashboard.href({ organizationId: identity.organization.id }),
        { status: 303, headers: NO_STORE },
      );
    },
    dashboard(context) {
      let identity = context.auth.identity;
      let noticeValue = context.session.get("notice");

      return context.render(
        <DashboardPage
          {...shellProps(identity, getCsrfToken(context))}
          notice={typeof noticeValue === "string" ? noticeValue : undefined}
        />,
        { headers: NO_STORE },
      );
    },
  },
});
