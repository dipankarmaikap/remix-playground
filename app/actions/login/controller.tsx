import * as s from 'remix/data-schema'
import { getCsrfToken } from 'remix/middleware/csrf'
import { redirect } from 'remix/response/redirect'
import { createController } from 'remix/router'

import { findUserByEmail, verifyPassword } from '../../data/users.ts'
import { routes } from '../../routes.ts'
import { LoginPage } from './page.tsx'
import { loginForm } from './schema.ts'

export default createController(routes.login, {
  actions: {
    index(context) {
      let noticeValue = context.session.get('notice')
      let notice = typeof noticeValue === 'string' ? noticeValue : undefined

      return context.render(<LoginPage csrfToken={getCsrfToken(context)} notice={notice} />)
    },
    action(context) {
      let parsed = s.parseSafe(loginForm, context.formData)
      let email = readText(context.formData, 'email')
      let csrfToken = getCsrfToken(context)

      if (!parsed.success) {
        return context.render(
          <LoginPage csrfToken={csrfToken} email={email} issues={parsed.issues} />,
          { status: 400 },
        )
      }

      let user = findUserByEmail(parsed.value.email)
      if (!user || !verifyPassword(user, parsed.value.password)) {
        return context.render(
          <LoginPage
            csrfToken={csrfToken}
            email={email}
            formError="That email and password don't match."
          />,
          { status: 401 },
        )
      }

      context.session.regenerateId()
      context.session.set('userId', user.id)
      return redirect(routes.dashboard.href(), 303)
    },
  },
})

function readText(formData: FormData, name: string): string {
  let value = formData.get(name)
  return typeof value === 'string' ? value : ''
}
