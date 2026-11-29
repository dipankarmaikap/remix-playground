import { getCsrfToken } from "remix/middleware/csrf";
import { redirect } from "remix/response/redirect";
import { createController } from "remix/router";

import { shellProps } from "./app-shell.tsx";
import { assets } from "../assets.ts";
import type { AuthIdentity } from "../data/identity.ts";
import { requireAccount } from "../middleware/authorization.ts";
import { routes } from "../routes.ts";
import { NO_STORE } from "../utils/response-headers.ts";
import { DashboardPage } from "./dashboard/page.tsx";
import { HomePage } from "./home/page.tsx";
import { SettingsPage } from "./settings/page.tsx";

export default createController(routes, {
  actions: {
    async assets(context) {
      return (
        (await assets.fetch(context.request)) ??
        new Response("Not Found", { status: 404 })
      );
    },
    async home(context) {
      let user = context.auth.ok ? context.auth.identity : undefined;

      // Only create a session/CSRF token when a signed-in user sees the logout form.
      return context.render(
        <HomePage
          csrfToken={user ? getCsrfToken(context) : undefined}
          user={user}
        />,
        { headers: NO_STORE },
      );
    },
    dashboard: {
      middleware: [requireAccount("Sign in to view your dashboard.")],
      async handler(context) {
        let identity = context.auth.identity;
        let noticeValue = context.session.get("notice");

        return context.render(
          <DashboardPage
            {...shellProps(identity, getCsrfToken(context))}
            notice={typeof noticeValue === "string" ? noticeValue : undefined}
          />,
          {
            headers: NO_STORE,
          },
        );
      },
    },
    settings: {
      middleware: [requireAccount("Sign in to view your settings.")],
      async handler(context) {
        let identity = context.auth.identity;

        return context.render(
          <SettingsPage {...shellProps(identity, getCsrfToken(context))} />,
          { headers: NO_STORE },
        );
      },
    },
    logout(context) {
      context.session.destroy();
      return redirect(routes.home.href(), { status: 303, headers: NO_STORE });
    },
    health() {
      return Response.json({ status: "ok" }, { headers: NO_STORE });
    },
  },
});
