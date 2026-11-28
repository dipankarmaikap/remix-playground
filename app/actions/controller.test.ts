import * as assert from 'remix/assert'
import { type TestContext, describe, it } from 'remix/test'

import { createTestRouter } from '../../test/router.ts'
import {
  get,
  hasSessionCookie,
  loadForm,
  post,
  readCookie,
  type TestRouter,
} from '../../test/utils.ts'
import { closeUserStore, initUserStore } from '../data/users.ts'
import { routes } from '../routes.ts'

function setup(t: TestContext): TestRouter {
  let router = createTestRouter()
  initUserStore(':memory:')
  t.after(() => {
    closeUserStore()
    router.rateLimiter.reset()
  })
  return router
}

async function register(router: TestRouter, email: string, password = 'correct-horse-battery-staple') {
  let form = await loadForm(router, routes.register.index.href())
  let response = await post(
    router,
    routes.register.action.href(),
    { _csrf: form.token, name: 'Ada Lovelace', email, password },
    form.cookie,
  )
  assert.equal(response.status, 303)
  assert.equal(response.headers.get('Location'), routes.dashboard.href())
  return readCookie(response)
}

describe('home route', () => {
  it('GET / returns the home page', async (t) => {
    let router = setup(t)

    let response = await get(router, routes.home.href())

    assert.equal(response.status, 200)
    assert.match(response.headers.get('Content-Type') ?? '', /text\/html/)
    assert.match(await response.text(), /<html[\s>]/)
  })
})

describe('assets route', () => {
  it('serves allow-listed module files', async (t) => {
    let router = setup(t)

    for (let file of ['app/routes.ts', 'app/ui/styles.ts', 'app/actions/public/entry.ts']) {
      let response = await get(router, routes.assets.href({ path: file }))
      assert.equal(response.status, 200, `expected ${file} to be served`)
    }
  })

  it('returns 404 for disallowed and missing files', async (t) => {
    let router = setup(t)

    for (let file of ['app/session.ts', 'app/middleware/rate-limit.ts', 'app/does-not-exist.ts']) {
      let response = await get(router, routes.assets.href({ path: file }))
      assert.equal(response.status, 404, `expected ${file} to be denied`)
    }
  })
})

describe('dashboard route', () => {
  it('redirects an anonymous visitor and shows the flash notice exactly once', async (t) => {
    let router = setup(t)

    let gated = await get(router, routes.dashboard.href())
    assert.equal(gated.status, 303)
    assert.equal(gated.headers.get('Location'), routes.login.index.href())
    let flashCookie = readCookie(gated)

    let withNotice = await get(router, routes.login.index.href(), flashCookie)
    let noticeHtml = await withNotice.text()
    assert.equal(withNotice.status, 200)
    assert.match(noticeHtml, /role="status"[^>]*>Sign in to view your dashboard\.</)
    let clearedCookie = readCookie(withNotice)

    let again = await get(router, routes.login.index.href(), clearedCookie)
    let againHtml = await again.text()
    assert.equal(again.status, 200)
    assert.ok(!againHtml.includes('Sign in to view your dashboard.'))
    assert.ok(!againHtml.includes('role="status"'))
  })

  it('redirects when the session references a deleted user', async (t) => {
    let router = setup(t)
    let cookie = await register(router, 'ada@example.com')

    // Drop the database but keep the signed session cookie: the auth scheme can
    // no longer verify its userId, so requireAuth's onFailure must fire.
    closeUserStore()
    initUserStore(':memory:')

    let response = await get(router, routes.dashboard.href(), cookie)
    assert.equal(response.status, 303)
    assert.equal(response.headers.get('Location'), routes.login.index.href())
  })
})

describe('logout route', () => {
  it('clears the session cookie on sign out', async (t) => {
    let router = setup(t)
    let authCookie = await register(router, 'ada@example.com')
    let dashboardForm = await loadForm(router, routes.dashboard.href(), authCookie)

    let response = await post(
      router,
      routes.logout.href(),
      { _csrf: dashboardForm.token },
      dashboardForm.cookie,
    )

    assert.equal(response.status, 303)
    assert.equal(response.headers.get('Location'), routes.home.href())

    let setCookie = response.headers
      .getSetCookie()
      .find((header) => header.startsWith('__session='))
    assert.ok(setCookie, 'expected a raw __session Set-Cookie header')
    assert.match(setCookie, /^__session=;/)

    let gated = await get(router, routes.dashboard.href(), readCookie(response))
    assert.equal(gated.status, 303)
  })

  it('rejects sign out without a CSRF token', async (t) => {
    let router = setup(t)
    let authCookie = await register(router, 'ada@example.com')

    let response = await post(router, routes.logout.href(), {}, authCookie)

    assert.equal(response.status, 403)
    assert.ok(!hasSessionCookie(response), 'a rejected sign out must not set a session cookie')
  })
})
