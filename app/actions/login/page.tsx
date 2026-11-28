import type { Handle } from 'remix/component'
import type { Issue } from 'remix/data-schema'

import {
  buttonStyle,
  errorStyle,
  fieldErrorStyle,
  fieldStyle,
  formStyle,
  inputStyle,
  labelStyle,
  linkStyle,
  noticeStyle,
  textStyle,
} from '../../ui/styles.ts'
import { Shell } from '../../ui/shell.tsx'
import { routes } from '../../routes.ts'
import { PasswordField } from '../public/password-field.tsx'

export interface LoginPageProps {
  csrfToken: string
  email?: string
  issues?: readonly Issue[]
  formError?: string
  notice?: string
}

export function LoginPage(handle: Handle<LoginPageProps>) {
  return () => {
    let { csrfToken, email = '', issues = [], formError, notice } = handle.props
    let emailIssue = issues.find((issue) => issue.path?.[0] === 'email')
    let passwordIssue = issues.find((issue) => issue.path?.[0] === 'password')

    return (
      <Shell
        title="Sign in — Remix Playground"
        heading="Sign in"
        intro="Welcome back. Use your email and password to continue."
      >
        <form method="post" action={routes.login.action.href()} mix={formStyle}>
          <input type="hidden" name="_csrf" value={csrfToken} />

          {notice ? <p role="status" mix={noticeStyle}>{notice}</p> : null}
          {formError ? <p role="alert" mix={errorStyle}>{formError}</p> : null}

          <div mix={fieldStyle}>
            <label htmlFor="email" mix={labelStyle}>
              Email <span aria-hidden="true">*</span>
            </label>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="username"
              spellCheck={false}
              autoCorrect="off"
              autoCapitalize="none"
              enterKeyHint="next"
              required
              defaultValue={email}
              aria-invalid={emailIssue ? true : undefined}
              aria-describedby={emailIssue ? 'email-error' : undefined}
              mix={inputStyle}
            />
            {emailIssue ? (
              <p id="email-error" mix={fieldErrorStyle}>
                {emailIssue.message}
              </p>
            ) : null}
          </div>

          <div mix={fieldStyle}>
            <PasswordField
              id="password"
              name="password"
              label="Password"
              autocomplete="current-password"
              invalid={Boolean(passwordIssue)}
              describedBy={passwordIssue ? 'password-error' : undefined}
              enterKeyHint="done"
            />
            {passwordIssue ? (
              <p id="password-error" mix={fieldErrorStyle}>
                {passwordIssue.message}
              </p>
            ) : null}
          </div>

          <button type="submit" mix={buttonStyle}>
            Sign in
          </button>
        </form>

        <p mix={textStyle}>
          New here? <a href={routes.register.index.href()} mix={linkStyle}>Create an account</a>
        </p>
      </Shell>
    )
  }
}
