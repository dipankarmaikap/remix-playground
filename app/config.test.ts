import * as assert from 'remix/assert'
import { describe, it } from 'remix/test'

import { readAppConfig } from './config.ts'

describe('readAppConfig', () => {
  it('keeps the proxy disabled unless explicitly enabled', () => {
    assert.equal(readAppConfig({}).trustProxy, false)
    assert.equal(readAppConfig({ TRUST_PROXY: 'false' }).trustProxy, false)
    assert.equal(readAppConfig({ TRUST_PROXY: '1' }).trustProxy, true)
    assert.equal(readAppConfig({ TRUST_PROXY: 'TRUE' }).trustProxy, true)
  })

  it('normalizes PUBLIC_ORIGIN to an origin-only string', () => {
    assert.equal(readAppConfig({ PUBLIC_ORIGIN: 'https://example.com/' }).publicOrigin, 'https://example.com')
    assert.equal(readAppConfig({}).publicOrigin, undefined)
  })

  it('rejects a PUBLIC_ORIGIN with a path or an invalid URL', () => {
    assert.throws(() => readAppConfig({ PUBLIC_ORIGIN: 'https://example.com/app' }), /origin only/)
    assert.throws(() => readAppConfig({ PUBLIC_ORIGIN: 'example.com' }), /absolute URL/)
  })
})
