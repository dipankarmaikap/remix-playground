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
    sessionStorage: createMemorySessionStorage(),
    database,
    ...options,
  });
  return Object.assign(router, { database });
}
