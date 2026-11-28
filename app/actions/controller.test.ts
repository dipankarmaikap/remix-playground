import { randomUUID } from 'node:crypto'
import * as assert from 'remix/assert'
import { describe, it } from 'remix/test'

import { router } from '../router.ts'
import { routes } from '../routes.ts'

describe('root controller', () => {
  it('GET / returns the home page', async () => {
    let response = await get(routes.home.href())

    assert.equal(response.status, 200)
    assert.match(response.headers.get('Content-Type') ?? '', /text\/html/)
    assert.match(await response.text(), /<html[\s>]/)
  })

  it('GET /login renders a sign-in form', async () => {
    let response = await get(routes.login.index.href())
    let html = await response.text()

    assert.equal(response.status, 200)
    assert.match(html, /autocomplete="username"/)
    assert.match(html, /autocomplete="current-password"/)
    assert.match(html, />Sign in</)
  })

  it('GET /register renders a sign-up form', async () => {
    let response = await get(routes.register.index.href())
    let html = await response.text()

    assert.equal(response.status, 200)
    assert.match(html, /autocomplete="name"/)
    assert.match(html, /autocomplete="new-password"/)
    assert.match(html, />Create account</)
  })

  it('GET /dashboard redirects an anonymous visitor to sign in', async () => {
    let response = await get(routes.dashboard.href())

    assert.equal(response.status, 303)
    assert.equal(response.headers.get('Location'), routes.login.index.href())
  })
})

describe('account flow', () => {
  it('registers, signs in, gates the dashboard, and signs out', async () => {
    let email = `${randomUUID()}@example.com`
    let password = 'correct-horse-battery-staple'

    let registerPage = await loadForm(routes.register.index.href())
    let registered = await post(routes.register.action.href(), {
      _csrf: registerPage.token,
      name: 'Ada Lovelace',
      email,
      password,
    }, registerPage.cookie)

    assert.equal(registered.status, 303)
    assert.equal(registered.headers.get('Location'), routes.dashboard.href())

    let sessionCookie = readCookie(registered)
    assert.ok(sessionCookie, 'registration did not set a session cookie')

    let dashboard = await get(routes.dashboard.href(), sessionCookie)
    let dashboardHtml = await dashboard.text()
    assert.equal(dashboard.status, 200)
    assert.match(dashboardHtml, /Ada Lovelace/)
    assert.match(dashboardHtml, /ada@example|@example\.com/)

    let logoutPage = await loadForm(routes.dashboard.href(), sessionCookie)
    let loggedOut = await post(routes.logout.href(), { _csrf: logoutPage.token }, logoutPage.cookie)

    assert.equal(loggedOut.status, 303)
    let gated = await get(routes.dashboard.href(), readCookie(loggedOut) ?? '')
    assert.equal(gated.status, 303)

    let loginPage = await loadForm(routes.login.index.href())
    let signedIn = await post(routes.login.action.href(), {
      _csrf: loginPage.token,
      email,
      password,
    }, loginPage.cookie)

    assert.equal(signedIn.status, 303)
    assert.equal(signedIn.headers.get('Location'), routes.dashboard.href())
    assert.match(await (await get(routes.dashboard.href(), readCookie(signedIn))).text(), /Ada Lovelace/)
  })

  it('rejects wrong passwords without creating a session', async () => {
    let email = `${randomUUID()}@example.com`
    let signup = await loadForm(routes.register.index.href())
    await post(routes.register.action.href(), {
      _csrf: signup.token,
      name: 'Grace Hopper',
      email,
      password: 'a-very-good-password',
    }, signup.cookie)

    let loginPage = await loadForm(routes.login.index.href())
    let response = await post(routes.login.action.href(), {
      _csrf: loginPage.token,
      email,
      password: 'the-wrong-password',
    }, loginPage.cookie)

    assert.equal(response.status, 401)
    assert.match(await response.text(), /don't match/)
  })

  it('rejects a duplicate email', async () => {
    let email = `${randomUUID()}@example.com`
    let first = await loadForm(routes.register.index.href())
    await post(routes.register.action.href(), {
      _csrf: first.token,
      name: 'First User',
      email,
      password: 'a-very-good-password',
    }, first.cookie)

    let second = await loadForm(routes.register.index.href())
    let response = await post(routes.register.action.href(), {
      _csrf: second.token,
      name: 'Second User',
      email,
      password: 'another-good-password',
    }, second.cookie)

    assert.equal(response.status, 409)
    assert.match(await response.text(), /already exists/)
  })
})

function request(path: string, init: RequestInit = {}): Request {
  return new Request(new URL(path, 'http://localhost'), init)
}

function get(path: string, cookie = ''): Promise<Response> {
  return router.fetch(request(path, cookie ? { headers: { Cookie: cookie } } : {}))
}

function post(path: string, body: Record<string, string>, cookie: string): Promise<Response> {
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

async function loadForm(path: string, cookie = ''): Promise<{ token: string; cookie: string }> {
  let response = await get(path, cookie)
  let html = await response.text()
  let token = html.match(/name="_csrf" value="([^"]+)"/)?.[1]

  assert.ok(token, `No CSRF token rendered at ${path}`)
  return { token, cookie: readCookie(response) ?? cookie }
}

function readCookie(response: Response): string | undefined {
  return response.headers
    .getSetCookie()
    .map((value) => value.split(';', 1)[0])
    .find((value) => value.startsWith('__session='))
}
