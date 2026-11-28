import * as assert from 'remix/assert'
import { describe, it } from 'remix/test'

import { resolveSessionSecret } from './session.ts'

describe('resolveSessionSecret', () => {
  it('throws outside tests when no secret is configured', () => {
    assert.throws(() => resolveSessionSecret({ NODE_ENV: 'production' }), /SESSION_SECRET/)
    assert.throws(() => resolveSessionSecret({ NODE_ENV: 'development' }), /SESSION_SECRET/)
    assert.throws(
      () => resolveSessionSecret({ NODE_ENV: 'production', SESSION_SECRET: '   ' }),
      /SESSION_SECRET/,
    )
  })

  it('rejects the published demo placeholder outside tests', () => {
    assert.throws(
      () =>
        resolveSessionSecret({
          NODE_ENV: 'production',
          SESSION_SECRET: 'development-only-session-secret-change-me',
        }),
      /SESSION_SECRET/,
    )
  })

  it('allows a fixed fallback in tests', () => {
    assert.equal(resolveSessionSecret({ NODE_ENV: 'test' }), 'test-only-session-secret-change-me')
    assert.equal(
      resolveSessionSecret({ NODE_ENV: 'test', SESSION_SECRET: '   ' }),
      'test-only-session-secret-change-me',
    )
  })

  it('returns a configured production secret, trimmed', () => {
    let secret = 'a-long-random-production-secret-0123456789'
    assert.equal(resolveSessionSecret({ NODE_ENV: 'production', SESSION_SECRET: secret }), secret)
    assert.equal(
      resolveSessionSecret({ NODE_ENV: 'production', SESSION_SECRET: `  ${secret}  ` }),
      secret,
    )
  })
})
