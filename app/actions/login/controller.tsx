import {
  completeAuth,
  createCredentialsAuthProvider,
  verifyCredentials,
} from "remix/auth";
import * as s from "remix/data-schema";
import { getCsrfToken } from "remix/middleware/csrf";
import { redirect } from "remix/response/redirect";
import { createController } from "remix/router";

import { resolveIdentity } from "../../data/identity.ts";
import { ensurePersonalOrganization } from "../../data/organizations.ts";
import { verifyCredentials as verifyUserCredentials } from "../../data/users.ts";
import { databaseContext } from "../../middleware/database.ts";
import { routes } from "../../routes.ts";
import { readText } from "../../utils/form-data/read-text.ts";
import { NO_STORE } from "../../utils/response-headers.ts";
import { LoginPage } from "./page.tsx";
import { loginForm } from "./schema.ts";

const credentialsProvider = createCredentialsAuthProvider({
  parse(context) {
    // The global formData() middleware populates this for form POSTs. If a
    // non-FormData body reaches the provider, read an empty form so credential
    // verification fails closed instead of throwing a middleware-order error.
    let formData = context.get(FormData) ?? new FormData();
    return {
      email: readText(formData, "email"),
      password: readText(formData, "password"),
    };
  },
  async verify({ email, password }, context) {
    let db = context.get(databaseContext);
    return (await verifyUserCredentials(db, email, password)) ?? null;
  },
});

export default createController(routes.login, {
  actions: {
    async index(context) {
      let noticeValue = context.session.get("notice");
      let notice = typeof noticeValue === "string" ? noticeValue : undefined;

      return context.render(
        <LoginPage csrfToken={getCsrfToken(context)} notice={notice} />,
        {
          headers: NO_STORE,
        },
      );
    },
    async action(context) {
      let parsed = s.parseSafe(loginForm, context.formData);
      let email = readText(context.formData, "email");
      let csrfToken = getCsrfToken(context);

      if (!parsed.success) {
        return context.render(
          <LoginPage
            csrfToken={csrfToken}
            email={email}
            issues={parsed.issues}
          />,
          { status: 400, headers: NO_STORE },
        );
      }

      let user = await verifyCredentials(credentialsProvider, context);
      if (!user) {
        return context.render(
          <LoginPage
            csrfToken={csrfToken}
            email={email}
            formError="That email and password don't match."
          />,
          { status: 401, headers: NO_STORE },
        );
      }

      let identity = await resolveIdentity(context.db, user.id);
      if (!identity) {
        // A legacy account created before personal organizations existed can
        // repair itself during the login POST instead of on every GET.
        await ensurePersonalOrganization(context.db, user);
        identity = await resolveIdentity(context.db, user.id);
      }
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
