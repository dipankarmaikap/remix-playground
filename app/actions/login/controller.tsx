import { completeAuth, createCredentialsAuthProvider, verifyCredentials } from 'remix/auth'
import * as s from 'remix/data-schema'
import { getCsrfToken } from 'remix/middleware/csrf'
import { redirect } from 'remix/response/redirect'
import { createController } from 'remix/router'

import { getMainScriptEntry } from '../../assets.ts'
import { verifyCredentials as verifyUserCredentials } from '../../data/users.ts'
import { databaseContext } from '../../middleware/database.ts'
import { routes } from '../../routes.ts'
import { readText } from '../form-data.ts'
import { NO_STORE } from '../response-headers.ts'
import { LoginPage } from './page.tsx'
import { loginForm } from './schema.ts'

const credentialsProvider = createCredentialsAuthProvider({
  parse(context) {
    let formData = context.get(FormData)
    if (!formData) {
      throw new Error('Expected formData() middleware before verifyCredentials()')
    }
    return {
      email: readText(formData, 'email'),
      password: readText(formData, 'password'),
    }
  },
  async verify({ email, password }, context) {
    return (await verifyUserCredentials(context.get(databaseContext), email, password)) ?? null
  },
})

export default createController(routes.login, {
  actions: {
    async index(context) {
      let noticeValue = context.session.get('notice')
      let notice = typeof noticeValue === 'string' ? noticeValue : undefined
      let scriptEntry = await getMainScriptEntry()

      return context.render(
        <LoginPage csrfToken={getCsrfToken(context)} scriptEntry={scriptEntry} notice={notice} />,
        { headers: NO_STORE },
      )
    },
    async action(context) {
      let parsed = s.parseSafe(loginForm, context.formData)
      let email = readText(context.formData, 'email')
      let csrfToken = getCsrfToken(context)
      let scriptEntry = await getMainScriptEntry()

      if (!parsed.success) {
        return context.render(
          <LoginPage csrfToken={csrfToken} scriptEntry={scriptEntry} email={email} issues={parsed.issues} />,
          { status: 400, headers: NO_STORE },
        )
      }

      let user = await verifyCredentials(credentialsProvider, context)
      if (!user) {
        return context.render(
          <LoginPage
            csrfToken={csrfToken}
            scriptEntry={scriptEntry}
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
