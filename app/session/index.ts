import { createCookie } from 'remix/cookie'
import { createCookieSessionStorage } from 'remix/session-storage/cookie'

const DEMO_SECRET = 'development-only-session-secret-change-me'
const TEST_SECRET = 'test-only-session-secret-change-me'
// The value that .env.example used to ship with. Keep rejecting it so anyone
// upgrading from that example cannot accidentally deploy with a known secret.
const PLACEHOLDER_SECRET = 'development-only-change-this-to-a-long-random-value'
const MIN_SECRET_LENGTH = 32
const KNOWN_BAD_SECRETS = new Set([DEMO_SECRET, TEST_SECRET, PLACEHOLDER_SECRET])

/**
 * Resolve the cookie signing secret. Tests may fall back to a fixed local
 * value; every other environment must supply a long, non-published secret and
 * must fail at startup rather than sign cookies with a known value.
 */
export function resolveSessionSecret(env: NodeJS.ProcessEnv = process.env): string {
  let secret = env.SESSION_SECRET?.trim()

  if (env.NODE_ENV === 'test') {
    return secret || TEST_SECRET
  }

  if (!secret || KNOWN_BAD_SECRETS.has(secret)) {
    throw new Error(
      'SESSION_SECRET must be set to a long random value and must not be a demo, test, or example placeholder. ' +
        'Set SESSION_SECRET before starting the server (required unless NODE_ENV=test).',
    )
  }

  if (secret.length < MIN_SECRET_LENGTH) {
    throw new Error(
      `SESSION_SECRET must be at least ${MIN_SECRET_LENGTH} characters long ` +
        '(generate one with `openssl rand -hex 32`).',
    )
  }

  return secret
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
