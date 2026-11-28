import { getCsrfToken } from 'remix/middleware/csrf'
import { redirect } from 'remix/response/redirect'
import { createController } from 'remix/router'

import { findUserById } from '../data/users.ts'
import { assets } from '../assets.ts'
import { routes } from '../routes.ts'
import { DashboardPage } from './dashboard-page.tsx'
import { HomePage } from './home-page.tsx'

export default createController(routes, {
  actions: {
    async assets(context) {
      return (await assets.fetch(context.request)) ?? new Response('Not Found', { status: 404 })
    },
    home(context) {
      let userId = readUserId(context.session.get('userId'))
      let user = userId ? findUserById(userId) : undefined

      return context.render(<HomePage csrfToken={getCsrfToken(context)} user={user} />)
    },
    dashboard(context) {
      let userId = readUserId(context.session.get('userId'))
      let user = userId ? findUserById(userId) : undefined

      if (!user) {
        context.session.flash('notice', 'Sign in to view your dashboard.')
        return redirect(routes.login.index.href(), 303)
      }

      return context.render(<DashboardPage csrfToken={getCsrfToken(context)} user={user} />)
    },
    logout(context) {
      context.session.destroy()
      return redirect(routes.home.href(), 303)
    },
  },
})

function readUserId(value: unknown): string | undefined {
  return typeof value === 'string' ? value : undefined
}
