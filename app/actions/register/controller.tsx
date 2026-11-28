import * as s from 'remix/data-schema'
import { getCsrfToken } from 'remix/middleware/csrf'
import { redirect } from 'remix/response/redirect'
import { createController } from 'remix/router'

import { createUser } from '../../data/users.ts'
import { routes } from '../../routes.ts'
import { RegisterPage } from './page.tsx'
import { registerForm } from './schema.ts'

export default createController(routes.register, {
  actions: {
    index(context) {
      return context.render(<RegisterPage csrfToken={getCsrfToken(context)} />)
    },
    action(context) {
      let parsed = s.parseSafe(registerForm, context.formData)
      let values = {
        name: readText(context.formData, 'name'),
        email: readText(context.formData, 'email'),
      }
      let csrfToken = getCsrfToken(context)

      if (!parsed.success) {
        return context.render(
          <RegisterPage csrfToken={csrfToken} values={values} issues={parsed.issues} />,
          { status: 400 },
        )
      }

      let user = createUser(parsed.value)
      if (!user) {
        return context.render(
          <RegisterPage
            csrfToken={csrfToken}
            values={values}
            formError="An account with that email already exists. Try signing in instead."
          />,
          { status: 409 },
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
