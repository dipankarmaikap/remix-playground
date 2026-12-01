import { getCsrfToken } from "remix/middleware/csrf";
import { redirect } from "remix/response/redirect";
import { createController } from "remix/router";

import { assets } from "../assets.ts";
import { routes } from "../routes.ts";
import { NO_STORE } from "../utils/response-headers.ts";
import { HomePage } from "./home/page.tsx";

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
    logout(context) {
      context.session.destroy();
      return redirect(routes.home.href(), { status: 303, headers: NO_STORE });
    },
    health() {
      return Response.json({ status: "ok" }, { headers: NO_STORE });
    },
  },
});
