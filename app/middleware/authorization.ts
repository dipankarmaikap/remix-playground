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
      return redirect(routes.dashboard.href(), {
        status: 303,
        headers: NO_STORE,
      });
    }
    return next();
  };
}

export function requireActiveOrganization(message: string): Middleware<{
  key: typeof Auth;
  value: GoodAuth<AuthIdentity>;
  property: "auth";
}> {
  return (context, next) => {
    let organizationId = (context.params as { organizationId?: string })
      .organizationId;
    if (organizationId) {
      let auth = context.get(Auth) as GoodAuth<AuthIdentity>;
      if (organizationId !== auth.identity.organization.id) {
        let session = context.get(Session);
        session?.flash("notice", message);
        return redirect(routes.dashboard.href(), {
          status: 303,
          headers: NO_STORE,
        });
      }
    }
    return next();
  };
}
