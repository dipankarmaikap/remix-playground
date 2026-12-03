import * as s from "remix/data-schema";
import { getCsrfToken } from "remix/middleware/csrf";
import { redirect } from "remix/response/redirect";
import { createController } from "remix/router";

import { updateUserName } from "../../../../data/users.ts";
import {
  requireAccount,
  requireOrganization,
} from "../../../../middleware/authorization.ts";
import { routes } from "../../../../routes.ts";
import { readText } from "../../../../utils/form-data/read-text.ts";
import { NO_STORE } from "../../../../utils/response-headers.ts";
import { readNotice } from "../../../read-notice.ts";
import { shellProps } from "../../shell.tsx";
import { ProfileSettingsPage } from "./page.tsx";
import { profileForm } from "./schema.ts";

export default createController(routes.app.settings.profile, {
  middleware: [
    requireAccount("Sign in to view your settings."),
    requireOrganization("That organization isn't active."),
  ],
  actions: {
    index(context) {
      let identity = context.auth.identity;
      return context.render(
        <ProfileSettingsPage
          {...shellProps(identity, getCsrfToken(context))}
          notice={readNotice(context.session)}
        />,
        { headers: NO_STORE },
      );
    },

    async action(context) {
      let identity = context.auth.identity;
      let parsed = s.parseSafe(profileForm, context.formData);

      if (!parsed.success) {
        return context.render(
          <ProfileSettingsPage
            {...shellProps(identity, getCsrfToken(context))}
            values={{ name: readText(context.formData, "name") }}
            issues={parsed.issues}
            notice={readNotice(context.session)}
          />,
          { status: 400, headers: NO_STORE },
        );
      }

      let updated = await updateUserName(
        context.db,
        identity.id,
        parsed.value.name,
      );
      context.session.flash(
        "notice",
        updated ? "Profile saved." : "We couldn't save your profile.",
      );
      return redirect(
        routes.app.settings.profile.index.href({
          organizationId: identity.organization.id,
        }),
        { status: 303, headers: NO_STORE },
      );
    },
  },
});
