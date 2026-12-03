import { Auth, requireAuth } from "remix/middleware/auth";
import type { GoodAuth } from "remix/middleware/auth";
import type { Middleware } from "remix/router";
import { redirect } from "remix/response/redirect";
import { Session } from "remix/session";

import type { AuthIdentity } from "../data/identity.ts";
import { hasPermission, type Permission } from "../data/rbac.ts";
import { routes } from "../routes.ts";
import { NO_STORE } from "../utils/response-headers.ts";

/** Authentication gate shared by every protected page. */
export function requireAccount(message: string) {
  return requireAuth<AuthIdentity>({
    onFailure(context) {
      let session = context.get(Session);
      session?.flash("notice", message);
      return redirect(routes.login.index.href(), {
        status: 303,
        headers: NO_STORE,
      });
    },
  });
}

/**
 * Permission gate for organization actions. Put it after `requireAccount()` in
 * a middleware array so `context.auth.identity` includes the active role.
 */
export function requirePermission(
  permission: Permission,
  message: string,
): Middleware<{
  key: typeof Auth;
  value: GoodAuth<AuthIdentity>;
  property: "auth";
}> {
  return (context, next) => {
    let auth = context.get(Auth) as GoodAuth<AuthIdentity>;
    let identity = auth.identity;
    if (!hasPermission(identity.role, permission)) {
      let session = context.get(Session);
      session?.flash("notice", message);
      return redirect(
        routes.app.dashboard.index.href({
          organizationId: identity.organization.id,
        }),
        {
          status: 303,
          headers: NO_STORE,
        },
      );
    }
    return next();
  };
}

export function requireOrganization(message: string): Middleware<{
  key: typeof Auth;
  value: GoodAuth<AuthIdentity>;
  property: "auth";
}> {
  return (context, next) => {
    let organizationId = (context.params as { organizationId?: string })
      .organizationId;
    if (!organizationId) return next();

    let auth = context.get(Auth) as GoodAuth<AuthIdentity>;
    let identity = auth.identity;
    let organization = identity.organizations.find(
      (item) => item.id === organizationId,
    );

    if (!organization) {
      let session = context.get(Session);
      session?.flash("notice", message);
      return redirect(
        routes.app.dashboard.index.href({
          organizationId: identity.organization.id,
        }),
        { status: 303, headers: NO_STORE },
      );
    }

    if (organizationId !== identity.organization.id) {
      // Select the URL's organization for this request only. GETs must not
      // persist state; the active organization changes through
      // `POST /app/organizations/switch` (and other explicit POST actions).
      let { role: _role, ...activeOrganization } = organization;
      let nextIdentity: AuthIdentity = {
        ...identity,
        organization: activeOrganization,
        role: organization.role,
      };
      context.set(
        Auth,
        { ...auth, identity: nextIdentity },
        { property: "auth" },
      );
    }

    return next();
  };
}
