import { redirect } from "remix/response/redirect";
import { createController } from "remix/router";

import { requireAccount } from "../../middleware/authorization.ts";
import { routes } from "../../routes.ts";
import { NO_STORE } from "../../utils/response-headers.ts";

export default createController(routes.app, {
  middleware: [requireAccount("Sign in to view your dashboard.")],
  actions: {
    index(context) {
      let identity = context.auth.identity;
      return redirect(
        routes.app.dashboard.index.href({
          organizationId: identity.organization.id,
        }),
        { status: 303, headers: NO_STORE },
      );
    },
  },
});
