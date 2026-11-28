import { createMemorySessionStorage } from 'remix/session-storage/memory'

import { createAppRouter, type CreateAppRouterOptions } from '../app/router.ts'

/**
 * A fresh router with its own rate limiter and isolated in-memory session
 * storage. Each test that mutates session or rate-limit state gets its own.
 */
export function createTestRouter(options: CreateAppRouterOptions = {}) {
  return createAppRouter({
    sessionStorage: createMemorySessionStorage(),
    ...options,
  })
}
