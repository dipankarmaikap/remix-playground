import { createCookie } from 'remix/cookie'
import { createCookieSessionStorage } from 'remix/session-storage/cookie'

const DEMO_SECRET = 'development-only-session-secret-change-me'
const TEST_SECRET = 'test-only-session-secret-change-me'

/**
 * Resolve the cookie signing secret. Tests may fall back to a fixed local
 * value; every other environment must supply a real secret and must not use
 * the published demo placeholder.
 */
export function resolveSessionSecret(env: NodeJS.ProcessEnv = process.env): string {
  let secret = env.SESSION_SECRET?.trim()

  if (env.NODE_ENV !== 'test' && (!secret || secret === DEMO_SECRET)) {
    throw new Error(
      'SESSION_SECRET must be set to a long random value and must not be the demo placeholder. ' +
        'Set SESSION_SECRET before starting the server (required unless NODE_ENV=test).',
    )
  }

  return secret || TEST_SECRET
}

// Fail fast at import time (before server.listen) so production never signs
// cookies with a demo or empty secret.
let secret = resolveSessionSecret()

export const sessionCookie = createCookie('__session', {
  secrets: [secret],
  httpOnly: true,
  // Be explicit: a TLS-terminating proxy leaves the request URL as http://,
  // so relying on the middleware's protocol inference would omit Secure.
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax',
  path: '/',
  maxAge: 60 * 60 * 24 * 7,
})

export const sessionStorage = createCookieSessionStorage()
