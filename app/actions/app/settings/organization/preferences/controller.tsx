import { getCsrfToken } from "remix/middleware/csrf";
import { createController } from "remix/router";

import {
  requireAccount,
  requireOrganization,
  requirePermission,
} from "../../../../../middleware/authorization.ts";
import { routes } from "../../../../../routes.ts";
import { NO_STORE } from "../../../../../utils/response-headers.ts";
import { readNotice } from "../../../../read-notice.ts";
import { shellProps } from "../../../shell.tsx";
import { OrganizationPreferencesPage } from "./page.tsx";

export default createController(routes.app.settings.organization.preferences, {
  middleware: [
    requireAccount("Sign in to view your settings."),
    requireOrganization("That organization isn't active."),
  ],
  actions: {
    index: {
      middleware: [
        requirePermission(
          "organization:update",
          "You can't edit organization settings.",
        ),
      ],
      handler(context) {
        let identity = context.auth.identity;

        return context.render(
          <OrganizationPreferencesPage
            {...shellProps(identity, getCsrfToken(context))}
            notice={readNotice(context.session)}
          />,
          { headers: NO_STORE },
        );
      },
    },
  },
});
