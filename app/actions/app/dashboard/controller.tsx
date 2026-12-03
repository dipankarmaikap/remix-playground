import { getCsrfToken } from "remix/middleware/csrf";
import { createController } from "remix/router";

import {
  requireAccount,
  requireOrganization,
  requirePermission,
} from "../../../middleware/authorization.ts";
import { routes } from "../../../routes.ts";
import { NO_STORE } from "../../../utils/response-headers.ts";
import { readNotice } from "../../read-notice.ts";
import { shellProps } from "../shell.tsx";
import { DashboardPage } from "./page.tsx";

export default createController(routes.app.dashboard, {
  middleware: [
    requireAccount("Sign in to view your dashboard."),
    requireOrganization("That organization isn't active."),
    requirePermission("organization:read", "You can't view this organization."),
  ],
  actions: {
    index(context) {
      let identity = context.auth.identity;

      return context.render(
        <DashboardPage
          {...shellProps(identity, getCsrfToken(context))}
          notice={readNotice(context.session)}
        />,
        { headers: NO_STORE },
      );
    },
  },
});
