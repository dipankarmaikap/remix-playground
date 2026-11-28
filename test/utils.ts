import * as assert from 'remix/assert'
import type { createTestRouter } from './router.ts'

/** Origin sent on every request because csrf({ allowMissingOrigin: false }). */
export const origin = 'http://localhost'

export type TestRouter = Awaited<ReturnType<typeof createTestRouter>>

export function request(path: string, init: RequestInit = {}): Request {
  let headers = new Headers(init.headers)
  if (!headers.has('Origin')) headers.set('Origin', origin)
  return new Request(new URL(path, origin), { ...init, headers })
}

export function get(router: TestRouter, path: string, cookie = ''): Promise<Response> {
  return router.fetch(request(path, cookie ? { headers: { Cookie: cookie } } : {}))
}

export function post(
  router: TestRouter,
  path: string,
  body: Record<string, string>,
  cookie = '',
): Promise<Response> {
  return router.fetch(
    request(path, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        ...(cookie ? { Cookie: cookie } : {}),
      },
      body: new URLSearchParams(body),
    }),
  )
}

/** True when the response sets the session cookie (asserting is left to readCookie). */
export function hasSessionCookie(response: Response): boolean {
  return response.headers.getSetCookie().some((header) => header.startsWith('__session='))
}

/**
 * Return the `__session` name=value pair from a response, failing loudly when a
 * session was expected but no cookie was set (testing guide, "Isolate stateful
 * app tests").
 */
export function readCookie(response: Response): string {
  let setCookie = response.headers
    .getSetCookie()
    .find((header) => header.startsWith('__session='))

  assert.ok(setCookie, 'Expected a __session cookie in the response')
  return setCookie.split(';', 1)[0]
}

/** Fetch a rendered form, extract its CSRF token and carry the session cookie forward. */
export async function loadForm(
  router: TestRouter,
  path: string,
  cookie = '',
): Promise<{ token: string; cookie: string }> {
  let response = await get(router, path, cookie)
  let html = await response.text()
  let token = html.match(/name="_csrf" value="([^"]+)"/)?.[1]

  assert.ok(token, `No CSRF token rendered at ${path}`)
  // A request that already carries a session with a token need not set a new
  // cookie; keep the incoming one in that case.
  return { token, cookie: hasSessionCookie(response) ? readCookie(response) : cookie }
}
