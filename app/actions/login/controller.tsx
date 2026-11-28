import { completeAuth, createCredentialsAuthProvider, verifyCredentials } from 'remix/auth'
import * as s from 'remix/data-schema'
import { getCsrfToken } from 'remix/middleware/csrf'
import { redirect } from 'remix/response/redirect'
import { createController } from 'remix/router'

import { verifyCredentials as verifyUserCredentials } from '../../data/users.ts'
import { databaseContext } from '../../middleware/database.ts'
import { routes } from '../../routes.ts'
import { readText } from '../form-data.ts'
import { LoginPage } from './page.tsx'
import { loginForm } from './schema.ts'

const credentialsProvider = createCredentialsAuthProvider({
  parse(context) {
    let formData = context.get(FormData)
    return {
      email: formData ? readText(formData, 'email') : '',
      password: formData ? readText(formData, 'password') : '',
    }
  },
  async verify({ email, password }, context) {
    // All credential verification goes through the data module boundary.
    return (await verifyUserCredentials(context.get(databaseContext), email, password)) ?? null
  },
})

const NO_STORE = { 'Cache-Control': 'no-store' }

export default createController(routes.login, {
  actions: {
    index(context) {
      let noticeValue = context.session.get('notice')
      let notice = typeof noticeValue === 'string' ? noticeValue : undefined

      return context.render(<LoginPage csrfToken={getCsrfToken(context)} notice={notice} />, {
        headers: NO_STORE,
      })
    },
    async action(context) {
      let parsed = s.parseSafe(loginForm, context.formData)
      let email = readText(context.formData, 'email')
      let csrfToken = getCsrfToken(context)

      if (!parsed.success) {
        return context.render(
          <LoginPage csrfToken={csrfToken} email={email} issues={parsed.issues} />,
          { status: 400, headers: NO_STORE },
        )
      }

      let user = await verifyCredentials(credentialsProvider, context)
      if (!user) {
        return context.render(
          <LoginPage
            csrfToken={csrfToken}
            email={email}
            formError="That email and password don't match."
          />,
          { status: 401, headers: NO_STORE },
        )
      }

      let session = completeAuth(context)
      session.set('auth', { userId: user.id })
      return redirect(routes.dashboard.href(), { status: 303, headers: NO_STORE })
    },
  },
})
