import { createCookie } from "remix/cookie";
import { createMemorySessionStorage } from "remix/session-storage/memory";
import type { TestContext } from "remix/test";

import { createAppRouter, type CreateAppRouterOptions } from "../app/router.ts";
import { TEST_SECRET } from "../app/session/index.ts";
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
      maxAge: 60 * 60 * 24 * 7,
    }),
    // Tests use a server-side in-memory store so sessions can be inspected and
    // revoked deterministically. Production uses signed cookie storage
    // (app/session/index.ts), which cannot revoke a captured cookie; tests that
    // exercise logout/session persistence should pass an explicit
    // `sessionStorage: undefined` to use the production path.
    sessionStorage: createMemorySessionStorage(),
    database,
    ...options,
  });
  return Object.assign(router, { database });
}
