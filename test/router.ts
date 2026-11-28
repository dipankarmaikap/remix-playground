import { createMemorySessionStorage } from 'remix/session-storage/memory'
import type { TestContext } from 'remix/test'

import { createAppRouter, type CreateAppRouterOptions } from '../app/router.ts'
import { createTestDatabase } from './database.ts'

export async function createTestRouter(t: TestContext, options: CreateAppRouterOptions = {}) {
  let database = await createTestDatabase(t)
  let router = createAppRouter({
    sessionStorage: createMemorySessionStorage(),
    database,
    ...options,
  })
  return Object.assign(router, { database })
}
