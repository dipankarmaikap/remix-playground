import { createCookie } from "remix/cookie";
import type { TestContext } from "remix/test";

import { createAppRouter, type CreateAppRouterOptions } from "../app/router.ts";
import { SESSION_TTL_SECONDS, TEST_SECRET } from "../app/session/index.ts";
import { createTestDatabase } from "./database.ts";

export type { CreateAppRouterOptions };

export async function createTestRouter(
  t: TestContext,
  options: CreateAppRouterOptions = {},
) {
  let database = await createTestDatabase(t);
  let router = createAppRouter({
    sessionCookie: createCookie("__session", {
      secrets: [TEST_SECRET],
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: SESSION_TTL_SECONDS,
    }),
    // The default is the production hybrid store: anonymous state in the signed
    // cookie, authenticated sessions in the test database. Tests that need a
    // different backend can pass `sessionStorage` explicitly.
    database,
    ...options,
  });
  return Object.assign(router, { database });
}
