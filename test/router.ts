import { createMemorySessionStorage } from 'remix/session-storage/memory'
import type { TestContext } from 'remix/test'

import { createAppRouter, type CreateAppRouterOptions } from '../app/router.ts'
import { createTestDatabase } from './database.ts'

/**
 * A fresh router with its own rate limiter, isolated in-memory session storage,
 * and its own migrated in-memory database. Each mutating test gets its own.
 */
export async function createTestRouter(t: TestContext, options: CreateAppRouterOptions = {}) {
  let database = await createTestDatabase(t)
  let router = createAppRouter({
    sessionStorage: createMemorySessionStorage(),
    database,
    ...options,
  })
  return Object.assign(router, { database })
}
