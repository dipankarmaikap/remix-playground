import { completeAuth } from "remix/auth";
import * as s from "remix/data-schema";
import { getCsrfToken } from "remix/middleware/csrf";
import { redirect } from "remix/response/redirect";
import { createController } from "remix/router";

import { resolveIdentity } from "../../data/identity.ts";
import { createUser } from "../../data/users.ts";
import { routes } from "../../routes.ts";
import { readText } from "../../utils/form-data/read-text.ts";
import { NO_STORE } from "../../utils/response-headers.ts";
import { RegisterPage } from "./page.tsx";
import { registerForm } from "./schema.ts";

export default createController(routes.register, {
  actions: {
    async index(context) {
      return context.render(
        <RegisterPage csrfToken={getCsrfToken(context)} />,
        {
          headers: NO_STORE,
        },
      );
    },
    async action(context) {
      let parsed = s.parseSafe(registerForm, context.formData);
      let values = {
        name: readText(context.formData, "name"),
        email: readText(context.formData, "email"),
      };
      let csrfToken = getCsrfToken(context);

      if (!parsed.success) {
        return context.render(
          <RegisterPage
            csrfToken={csrfToken}
            values={values}
            issues={parsed.issues}
          />,
          { status: 400, headers: NO_STORE },
        );
      }

      let user = await createUser(context.db, parsed.value);
      if (!user) {
        // Deliberately generic and the same 400 used for validation failures:
        // do not add a distinct status or copy that confirms whether the email
        // is registered. A registration form that signs successful users in
        // can still reveal existence (303 vs 400) without an email-verification
        // step; this is an accepted tradeoff, mitigated by the rate limiter.
        return context.render(
          <RegisterPage
            csrfToken={csrfToken}
            values={values}
            formError="We couldn't create your account. Check your details and try again."
          />,
          { status: 400, headers: NO_STORE },
        );
      }

      let identity = await resolveIdentity(context.db, user.id);
      let session = completeAuth(context);
      session.set("auth", {
        userId: user.id,
        organizationId: identity?.organization.id,
      });

      let pendingInvitation = session.get("invitationToken");
      let destination =
        typeof pendingInvitation === "string"
          ? routes.invitations.show.href({ token: pendingInvitation })
          : identity
            ? routes.app.dashboard.index.href({
                organizationId: identity.organization.id,
              })
            : routes.app.index.href();
      session.unset("invitationToken");
      return redirect(destination, {
        status: 303,
        headers: NO_STORE,
      });
    },
  },
});
