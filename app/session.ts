import { createCookie } from 'remix/cookie'
import { createCookieSessionStorage } from 'remix/session-storage/cookie'

// Set SESSION_SECRET to a long random value when deploying. The fallback is
// only suitable for local development.
let secret = process.env.SESSION_SECRET ?? 'development-only-session-secret-change-me'

export const sessionCookie = createCookie('__session', {
  secrets: [secret],
  httpOnly: true,
  sameSite: 'lax',
  path: '/',
  maxAge: 60 * 60 * 24 * 7,
})

export const sessionStorage = createCookieSessionStorage()
