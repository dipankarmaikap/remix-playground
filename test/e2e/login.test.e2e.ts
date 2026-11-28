import * as assert from 'remix/assert'
import { createTestServer } from 'remix/node-fetch-server/test'
import { describe, it } from 'remix/test'

import { createUser } from '../../app/data/users.ts'
import { routes } from '../../app/routes.ts'
import { createTestRouter } from '../router.ts'

describe('login journey', () => {
  it('signs in with valid credentials and lands on the dashboard', async (t) => {
    let router = await createTestRouter(t)
    await createUser(router.database, {
      name: 'Ada Lovelace',
      email: 'ada@example.com',
      password: 'correct-horse-battery-staple',
    })
    let page = await t.serve(await createTestServer(router.fetch))

    await page.goto(routes.login.index.href())
    await page.getByLabel('Email').fill('ada@example.com')
    await page.getByLabel('Password').fill('correct-horse-battery-staple')
    await page.getByRole('button', { name: 'Sign in' }).click()

    await page.getByRole('heading', { name: 'Dashboard' }).waitFor()
    assert.equal(new URL(page.url()).pathname, routes.dashboard.href())
    await page.getByText('ada@example.com').waitFor()
  })

  it('shows a generic error for a wrong password and keeps the dashboard protected', async (t) => {
    let router = await createTestRouter(t)
    await createUser(router.database, {
      name: 'Ada Lovelace',
      email: 'ada@example.com',
      password: 'correct-horse-battery-staple',
    })
    let page = await t.serve(await createTestServer(router.fetch))

    await page.goto(routes.login.index.href())
    await page.getByLabel('Email').fill('ada@example.com')
    await page.getByLabel('Password').fill('not-the-password')
    await page.getByRole('button', { name: 'Sign in' }).click()

    await page.getByRole('alert').waitFor()
    assert.match(await page.getByRole('alert').innerText(), /That email and password don.t match\./)
    assert.equal(new URL(page.url()).pathname, routes.login.index.href())

    await page.goto(routes.dashboard.href())
    await page.getByRole('heading', { name: 'Sign in' }).waitFor()
    assert.equal(new URL(page.url()).pathname, routes.login.index.href())
    await page.getByText('Sign in to view your dashboard.').waitFor()
  })
})
