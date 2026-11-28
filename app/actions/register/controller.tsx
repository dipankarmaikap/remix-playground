import { completeAuth } from 'remix/auth'
import * as s from 'remix/data-schema'
import { getCsrfToken } from 'remix/middleware/csrf'
import { redirect } from 'remix/response/redirect'
import { createController } from 'remix/router'

import { getMainScriptEntry } from '../../assets.ts'
import { createUser } from '../../data/users.ts'
import { routes } from '../../routes.ts'
import { readText } from '../form-data.ts'
import { NO_STORE } from '../response-headers.ts'
import { RegisterPage } from './page.tsx'
import { registerForm } from './schema.ts'

export default createController(routes.register, {
  actions: {
    async index(context) {
      let scriptEntry = await getMainScriptEntry()
      return context.render(
        <RegisterPage csrfToken={getCsrfToken(context)} scriptEntry={scriptEntry} />,
        { headers: NO_STORE },
      )
    },
    async action(context) {
      let parsed = s.parseSafe(registerForm, context.formData)
      let values = {
        name: readText(context.formData, 'name'),
        email: readText(context.formData, 'email'),
      }
      let csrfToken = getCsrfToken(context)
      let scriptEntry = await getMainScriptEntry()

      if (!parsed.success) {
        return context.render(
          <RegisterPage csrfToken={csrfToken} scriptEntry={scriptEntry} values={values} issues={parsed.issues} />,
          { status: 400, headers: NO_STORE },
        )
      }

      let user = await createUser(context.db, parsed.value)
      if (!user) {
        // Deliberately generic: do not confirm whether the email is registered.
        return context.render(
          <RegisterPage
            csrfToken={csrfToken}
            scriptEntry={scriptEntry}
            values={values}
            formError="We couldn't create your account. Check your details and try again."
          />,
          { status: 409, headers: NO_STORE },
        )
      }

      let session = completeAuth(context)
      session.set('auth', { userId: user.id })
      return redirect(routes.dashboard.href(), { status: 303, headers: NO_STORE })
    },
  },
})
