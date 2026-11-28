import * as assert from 'remix/assert'
import { describe, it } from 'remix/test'

import {
  closeUserStore,
  createUser,
  findUserById,
  initUserStore,
  verifyCredentials,
} from './users.ts'

describe('user store', () => {
  it('creates a user and verifies credentials without exposing the hash', async (t) => {
    initUserStore(':memory:')
    t.after(() => closeUserStore())

    let user = await createUser({
      name: 'Ada Lovelace',
      email: '  ADA@Example.COM  ',
      password: 'correct-horse-battery-staple',
    })

    assert.ok(user)
    assert.equal(user.name, 'Ada Lovelace')
    assert.equal(user.email, 'ada@example.com')
    assert.ok(user.id)
    assert.ok(user.createdAt)
    assert.deepEqual(Object.keys(user).sort(), ['createdAt', 'email', 'id', 'name'])
    assert.ok(!('passwordHash' in user))

    let verified = await verifyCredentials('ada@example.com', 'correct-horse-battery-staple')
    assert.ok(verified)
    assert.deepEqual(verified, user)
    assert.ok(!('passwordHash' in verified))
  })

  it('rejects bad credentials and duplicate emails, and returns only public fields', async (t) => {
    initUserStore(':memory:')
    t.after(() => closeUserStore())

    let user = await createUser({
      name: 'Grace Hopper',
      email: 'grace@example.com',
      password: 'a-very-good-password',
    })
    assert.ok(user)

    assert.equal(await verifyCredentials('grace@example.com', 'wrong-password'), undefined)
    assert.equal(await verifyCredentials('nobody@example.com', 'a-very-good-password'), undefined)
    assert.equal(
      await createUser({
        name: 'Someone Else',
        email: ' GRACE@example.com ',
        password: 'another-good-password',
      }),
      null,
    )

    let byId = findUserById(user.id)
    assert.ok(byId)
    // SQLite returns a null-prototype row, so compare fields rather than prototypes.
    assert.equal(byId.id, user.id)
    assert.equal(byId.name, user.name)
    assert.equal(byId.email, user.email)
    assert.equal(byId.createdAt, user.createdAt)
    assert.deepEqual(Object.keys(byId).sort(), ['createdAt', 'email', 'id', 'name'])
    assert.ok(!('passwordHash' in byId))
    assert.equal(findUserById('not-a-user-id'), undefined)
  })
})
