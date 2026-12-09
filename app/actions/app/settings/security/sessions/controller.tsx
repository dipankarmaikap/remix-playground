import type { RemixNode } from "remix/component";
import type { Database } from "remix/data-table";
import { getCsrfToken } from "remix/middleware/csrf";
import { redirect } from "remix/response/redirect";
import { createController } from "remix/router";
import type { Session } from "remix/session";

import {
  deleteAllSessionsForUser,
  deleteOtherSessionsForUser,
  deleteSessionForUser,
  listSessionsForUser,
  summarizeSession,
} from "../../../../../data/sessions.ts";
import type { AuthIdentity } from "../../../../../data/identity.ts";
import {
  requireAccount,
  requireOrganization,
} from "../../../../../middleware/authorization.ts";
import { routes } from "../../../../../routes.ts";
import { NO_STORE } from "../../../../../utils/response-headers.ts";
import { readNotice } from "../../../../read-notice.ts";
import { shellProps } from "../../../shell.tsx";
import { SecuritySettingsPage } from "./page.tsx";

interface RenderContext {
  db: Database;
  session: Session;
  render: (node: RemixNode, init?: ResponseInit) => Response;
}

function sessionsHref(organizationId: string) {
  return routes.app.settings.security.sessions.index.href({ organizationId });
}

function failWithNotice(
  session: Session,
  organizationId: string,
  message: string,
) {
  session.flash("notice", message);
  return redirect(sessionsHref(organizationId), {
    status: 303,
    headers: NO_STORE,
  });
}

async function renderSecurity(
  context: RenderContext,
  identity: AuthIdentity,
  csrfToken: string,
) {
  let rows = await listSessionsForUser(context.db, identity.id);
  let sessions = rows.map((row) => summarizeSession(row, context.session.id));

  return context.render(
    <SecuritySettingsPage
      {...shellProps(identity, csrfToken)}
      sessions={sessions}
      notice={readNotice(context.session)}
    />,
    { headers: NO_STORE },
  );
}

export default createController(routes.app.settings.security.sessions, {
  middleware: [
    requireAccount("Sign in to view your settings."),
    requireOrganization("That organization isn't active."),
  ],
  actions: {
    async index(context) {
      let identity = context.auth.identity;
      return renderSecurity(context, identity, getCsrfToken(context));
    },

    async revokeSession(context) {
      let identity = context.auth.identity;
      let organizationId = identity.organization.id;
      let sessionId = context.params.sessionId;

      if (sessionId === context.session.id) {
        return failWithNotice(
          context.session,
          organizationId,
          "Use Sign out to end this browser's session.",
        );
      }

      let revoked = await deleteSessionForUser(
        context.db,
        sessionId,
        identity.id,
      );
      return failWithNotice(
        context.session,
        organizationId,
        revoked ? "Session signed out." : "That session is already gone.",
      );
    },

    async revokeOtherSessions(context) {
      let identity = context.auth.identity;
      let organizationId = identity.organization.id;
      let count = await deleteOtherSessionsForUser(
        context.db,
        identity.id,
        context.session.id,
      );
      return failWithNotice(
        context.session,
        organizationId,
        count === 1
          ? "Signed out 1 other session."
          : `Signed out ${count} other sessions.`,
      );
    },

    async revokeAllSessions(context) {
      let identity = context.auth.identity;
      await deleteAllSessionsForUser(context.db, identity.id);
      context.session.destroy();
      return redirect(routes.home.href(), {
        status: 303,
        headers: NO_STORE,
      });
    },
  },
});
