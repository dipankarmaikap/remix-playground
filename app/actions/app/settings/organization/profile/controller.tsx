import * as s from "remix/data-schema";
import { getCsrfToken } from "remix/middleware/csrf";
import { redirect } from "remix/response/redirect";
import { createController } from "remix/router";

import { resolveIdentity } from "../../../../../data/identity.ts";
import {
  deleteOrganization,
  ensurePersonalOrganization,
  updateOrganizationName,
} from "../../../../../data/organizations.ts";
import { hasPermission } from "../../../../../data/rbac.ts";
import {
  requireAccount,
  requireOrganization,
  requirePermission,
} from "../../../../../middleware/authorization.ts";
import { routes } from "../../../../../routes.ts";
import { readText } from "../../../../../utils/form-data/read-text.ts";
import { NO_STORE } from "../../../../../utils/response-headers.ts";
import { readNotice } from "../../../../read-notice.ts";
import { shellProps } from "../../../shell.tsx";
import { OrganizationSettingsPage } from "./page.tsx";
import { organizationForm } from "./schema.ts";

export default createController(routes.app.settings.organization.profile, {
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
          <OrganizationSettingsPage
            {...shellProps(identity, getCsrfToken(context))}
            notice={readNotice(context.session)}
            canDelete={hasPermission(identity.role, "organization:delete")}
          />,
          { headers: NO_STORE },
        );
      },
    },

    action: {
      middleware: [
        requirePermission(
          "organization:update",
          "You can't edit organization settings.",
        ),
      ],
      async handler(context) {
        let identity = context.auth.identity;
        let organizationId = identity.organization.id;
        let parsed = s.parseSafe(organizationForm, context.formData);

        if (!parsed.success) {
          return context.render(
            <OrganizationSettingsPage
              {...shellProps(identity, getCsrfToken(context))}
              values={{ name: readText(context.formData, "name") }}
              issues={parsed.issues}
              notice={readNotice(context.session)}
              canDelete={hasPermission(identity.role, "organization:delete")}
            />,
            { status: 400, headers: NO_STORE },
          );
        }

        await updateOrganizationName(
          context.db,
          organizationId,
          parsed.value.name,
        );
        context.session.flash("notice", "Organization settings saved.");
        return redirect(
          routes.app.settings.organization.profile.index.href({
            organizationId,
          }),
          { status: 303, headers: NO_STORE },
        );
      },
    },

    destroy: {
      middleware: [
        requirePermission(
          "organization:delete",
          "Only owners can delete organizations.",
        ),
      ],
      async handler(context) {
        let identity = context.auth.identity;
        let organizationId = identity.organization.id;
        if (readText(context.formData, "confirm") !== "yes") {
          context.session.flash("notice", "Confirm the deletion first.");
          return redirect(
            routes.app.settings.organization.profile.index.href({
              organizationId,
            }),
            { status: 303, headers: NO_STORE },
          );
        }

        let deleted = await deleteOrganization(context.db, organizationId);
        if (!deleted) {
          context.session.flash(
            "notice",
            "That organization no longer exists.",
          );
          return redirect(routes.app.index.href(), {
            status: 303,
            headers: NO_STORE,
          });
        }

        // Deleting the last organization must leave a usable account, so repair
        // the personal organization here rather than on a later GET.
        await ensurePersonalOrganization(context.db, identity);
        let nextIdentity = await resolveIdentity(context.db, identity.id);
        // Deleting an organization changes the active organization, not the
        // signed-in identity, so the session id is left intact.
        let session = context.session;
        if (nextIdentity) {
          session.set("auth", {
            userId: identity.id,
            organizationId: nextIdentity.organization.id,
          });
        } else {
          session.unset("auth");
        }
        session.flash("notice", "Organization deleted.");
        return redirect(
          nextIdentity
            ? routes.app.dashboard.index.href({
                organizationId: nextIdentity.organization.id,
              })
            : routes.app.index.href(),
          {
            status: 303,
            headers: NO_STORE,
          },
        );
      },
    },
  },
});
