import type { Handle } from 'remix/component'

import type { User } from '../data/users.ts'
import { routes } from '../routes.ts'
import {
  linkStyle,
  navStyle,
  quietButtonStyle,
  textStyle,
} from '../ui/styles.ts'
import { Shell } from '../ui/shell.tsx'

export interface HomePageProps {
  csrfToken: string
  user?: User
}

export function HomePage(handle: Handle<HomePageProps>) {
  return () => {
    let { csrfToken, user } = handle.props

    return (
      <Shell
        title="Remix Playground"
        heading="Remix Playground"
        intro={
          user
            ? `Signed in as ${user.name}.`
            : 'A small Remix app with sign in, sign up, and a protected dashboard.'
        }
      >
        <nav aria-label="Account" mix={navStyle}>
          {user ? (
            <>
              <a href={routes.dashboard.href()} mix={linkStyle}>
                Dashboard
              </a>
              <form method="post" action={routes.logout.href()}>
                <input type="hidden" name="_csrf" value={csrfToken} />
                <button type="submit" mix={quietButtonStyle}>
                  Sign out
                </button>
              </form>
            </>
          ) : (
            <>
              <a href={routes.login.index.href()} mix={linkStyle}>
                Sign in
              </a>
              <a href={routes.register.index.href()} mix={linkStyle}>
                Create account
              </a>
            </>
          )}
        </nav>
        {user ? null : (
          <p mix={textStyle}>Accounts are stored locally in SQLite. No email is sent.</p>
        )}
      </Shell>
    )
  }
}
