import * as assert from 'remix/assert'
import { RequestContext, type NextFunction } from 'remix/router'
import { describe, it } from 'remix/test'

import { createTestRouter } from '../../test/router.ts'
import { post } from '../../test/utils.ts'
import { createRateLimiter } from './rate-limit.ts'

describe('createRateLimiter', () => {
  it('allows two requests, blocks the third with Retry-After, then clears on reset', async () => {
    let limiter = createRateLimiter({ max: 2, windowMs: 60_000 })
    let next: NextFunction = async () => new Response('ok')
    let context = () => new RequestContext(new Request('http://localhost/login'))

    assert.equal((await limiter(context(), next)).status, 200)
    assert.equal(limiter.size, 1)
    assert.equal((await limiter(context(), next)).status, 200)
    assert.equal(limiter.size, 1)

    let blocked = await limiter(context(), next)
    assert.equal(blocked.status, 429)
    assert.ok(Number(blocked.headers.get('Retry-After')) >= 1)
    assert.match(blocked.headers.get('Cache-Control') ?? '', /no-store/)

    limiter.reset()
    assert.equal(limiter.size, 0)
    assert.equal((await limiter(context(), next)).status, 200)
  })

  it('throttles auth POSTs in the real router stack and can be reset', async (t) => {
    let router = createTestRouter({ rateLimit: { max: 1, windowMs: 60_000 } })
    t.after(() => router.rateLimiter.reset())

    let first = await post(router, '/login', {
      email: 'nobody@example.com',
      password: 'correct-horse-battery-staple',
    })
    assert.notEqual(first.status, 429)

    let blocked = await post(router, '/login', {
      email: 'nobody@example.com',
      password: 'correct-horse-battery-staple',
    })
    assert.equal(blocked.status, 429)
    assert.ok(Number(blocked.headers.get('Retry-After')) >= 1)

    router.rateLimiter.reset()
    let afterReset = await post(router, '/login', {
      email: 'nobody@example.com',
      password: 'correct-horse-battery-staple',
    })
    assert.notEqual(afterReset.status, 429)
  })
})
