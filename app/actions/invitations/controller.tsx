import { completeAuth } from "remix/auth";
import type { RemixNode } from "remix/component";
import { getCsrfToken } from "remix/middleware/csrf";
import { redirect } from "remix/response/redirect";
import { createController } from "remix/router";

import {
  acceptInvitation,
  findPendingInvitationByToken,
} from "../../data/invitations.ts";
import { findOrganizationById } from "../../data/organizations.ts";
import { roleLabel } from "../../data/rbac.ts";
import { findUserById } from "../../data/users.ts";
import { requireAccount } from "../../middleware/authorization.ts";

import { routes } from "../../routes.ts";
import { NO_STORE } from "../../utils/response-headers.ts";
import { InvitationPage } from "./page.tsx";

function invitationHeaders() {
  return { ...NO_STORE, "Referrer-Policy": "no-referrer" };
}

function invalid<
  C extends {
    render: (node: RemixNode, init?: ResponseInit) => Response;
  },
>(context: C) {
  return context.render(<InvitationPage state="invalid" />, {
    status: 404,
    headers: invitationHeaders(),
  });
}

export default createController(routes.invitations, {
  actions: {
    async show(context) {
      let token = context.params.token;
      let invitation = await findPendingInvitationByToken(context.db, token);

      if (!invitation) return invalid(context);

      let organization = await findOrganizationById(
        context.db,
        invitation.organization_id,
      );
      if (!organization) return invalid(context);

      let inviter = await findUserById(context.db, invitation.invited_by);
      let csrfToken = getCsrfToken(context);
      let details = {
        csrfToken,
        organizationName: organization.name,
        inviterName: inviter?.name,
        email: invitation.email,
        role: roleLabel(invitation.role),
      };

      if (context.auth.ok) {
        let signedInEmail = context.auth.identity.email.toLowerCase();
        return context.render(
          <InvitationPage
            {...details}
            state={
              signedInEmail === invitation.email ? "valid" : "wrong-account"
            }
            acceptAction={routes.invitations.accept.href({ token })}
          />,
          { headers: invitationHeaders() },
        );
      }

      // Login and register hand off to this link after authentication.
      context.session.set("invitationToken", token);
      return context.render(
        <InvitationPage {...details} state="signed-out" />,
        { headers: invitationHeaders() },
      );
    },

    accept: {
      middleware: [requireAccount("Sign in to accept this invitation.")],
      async handler(context) {
        let identity = context.auth.identity;
        let token = context.params.token;
        let invitation = await findPendingInvitationByToken(context.db, token);

        if (!invitation || invitation.email !== identity.email) {
          return invalid(context);
        }

        let result = await acceptInvitation(context.db, {
          invitationId: invitation.id,
          userId: identity.id,
        });
        if (result === "invalid") {
          return invalid(context);
        }

        let session = completeAuth(context);
        session.set("auth", {
          userId: identity.id,
          organizationId: invitation.organization_id,
        });
        session.unset("invitationToken");
        session.flash(
          "notice",
          result === "joined"
            ? "You joined the organization."
            : "You're already a member.",
        );
        return redirect(
          routes.app.dashboard.index.href({
            organizationId: invitation.organization_id,
          }),
          {
            status: 303,
            headers: NO_STORE,
          },
        );
      },
    },
  },
});
