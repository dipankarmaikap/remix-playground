import type { ScriptEntry } from 'remix/assets'
import type { Handle } from 'remix/component'

import type { User } from '../data/tables.ts'
import { routes } from '../routes.ts'
import { linkStyle, navStyle, textStyle } from '../ui/styles.ts'
import { SignOutForm } from '../ui/sign-out-form.tsx'
import { Shell } from './shell.tsx'

export interface HomePageProps {
  csrfToken?: string
  scriptEntry: ScriptEntry
  user?: User
}

export function HomePage(handle: Handle<HomePageProps>) {
  return () => {
    let { csrfToken, scriptEntry, user } = handle.props

    return (
      <Shell
        scriptEntry={scriptEntry}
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
              {csrfToken ? <SignOutForm csrfToken={csrfToken} /> : null}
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
