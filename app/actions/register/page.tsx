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
  textStyle,
} from '../../ui/styles.ts'
import { Shell } from '../../ui/shell.tsx'
import { routes } from '../../routes.ts'
import { PasswordField } from '../public/password-field.tsx'

export interface RegisterPageProps {
  csrfToken: string
  values?: { name: string; email: string }
  issues?: readonly Issue[]
  formError?: string
}

export function RegisterPage(handle: Handle<RegisterPageProps>) {
  return () => {
    let { csrfToken, values, issues = [], formError } = handle.props
    let nameIssue = issues.find((issue) => issue.path?.[0] === 'name')
    let emailIssue = issues.find((issue) => issue.path?.[0] === 'email')
    let passwordIssue = issues.find((issue) => issue.path?.[0] === 'password')
    let passwordHint = passwordIssue ? 'password-hint password-error' : 'password-hint'

    return (
      <Shell
        title="Create account — Remix Playground"
        heading="Create account"
        intro="One name, your email, and a password — then you're in."
      >
        <form method="post" action={routes.register.action.href()} mix={formStyle}>
          <input type="hidden" name="_csrf" value={csrfToken} />

          {formError ? <p role="alert" mix={errorStyle}>{formError}</p> : null}

          <div mix={fieldStyle}>
            <label htmlFor="name" mix={labelStyle}>
              Name <span aria-hidden="true">*</span>
            </label>
            <input
              id="name"
              name="name"
              type="text"
              autoComplete="name"
              required
              maxLength={80}
              enterKeyHint="next"
              defaultValue={values?.name}
              aria-invalid={nameIssue ? true : undefined}
              aria-describedby={nameIssue ? 'name-error' : undefined}
              mix={inputStyle}
            />
            {nameIssue ? (
              <p id="name-error" mix={fieldErrorStyle}>
                {nameIssue.message}
              </p>
            ) : null}
          </div>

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
              defaultValue={values?.email}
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
              autocomplete="new-password"
              minLength={8}
              invalid={Boolean(passwordIssue)}
              describedBy={passwordHint}
              enterKeyHint="done"
            />
            <p id="password-hint" mix={textStyle}>
              At least 8 characters. Your browser can generate a strong one for you.
            </p>
            {passwordIssue ? (
              <p id="password-error" mix={fieldErrorStyle}>
                {passwordIssue.message}
              </p>
            ) : null}
          </div>

          <button type="submit" mix={buttonStyle}>
            Create account
          </button>
        </form>

        <p mix={textStyle}>
          Already have an account? <a href={routes.login.index.href()} mix={linkStyle}>Sign in</a>
        </p>
      </Shell>
    )
  }
}
