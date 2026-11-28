import type { Handle } from "remix/component";
import type { Issue } from "remix/data-schema";

import {
  buttonStyle,
  fieldErrorStyle,
  focusRingStyle,
  formStyle,
  linkStyle,
  messageStyle,
  textStyle,
} from "../../ui/styles.ts";
import { Shell } from "../shell.tsx";
import { routes } from "../../routes.ts";
import { EmailField } from "../../ui/email-field.tsx";
import { FocusError } from "../public/focus-error.tsx";
import { FocusNotice } from "../public/focus-notice.tsx";
import { PasswordField } from "../public/password-field.tsx";

export interface LoginPageProps {
  csrfToken: string;
  email?: string;
  issues?: readonly Issue[];
  formError?: string;
  notice?: string;
}

export function LoginPage(handle: Handle<LoginPageProps>) {
  return () => {
    let {
      csrfToken,
      email = "",
      issues = [],
      formError,
      notice,
    } = handle.props;
    let emailIssue = issues.find((issue) => issue.path?.[0] === "email");
    let passwordIssue = issues.find((issue) => issue.path?.[0] === "password");

    return (
      <Shell
        title="Sign in — Remix Playground"
        heading="Sign in"
        intro="Welcome back. Use your email and password to continue."
      >
        <p mix={textStyle}>
          Fields marked <span aria-hidden="true">*</span> are required.
        </p>

        <form method="post" action={routes.login.action.href()} mix={formStyle}>
          <input
            type="hidden"
            name="_csrf"
            value={csrfToken}
            autoComplete="off"
          />

          {notice ? (
            <>
              <p
                role="status"
                data-flash-notice
                tabIndex={-1}
                data-tone="notice"
                mix={messageStyle}
              >
                {notice}
              </p>
              <FocusNotice />
            </>
          ) : null}
          {formError ? (
            <p
              role="alert"
              mix={messageStyle}
              data-form-error
              tabIndex={-1}
              data-tone="error"
            >
              {formError}
            </p>
          ) : null}

          <EmailField value={email} issue={emailIssue} />

          <PasswordField
            id="password"
            name="password"
            label="Password"
            autocomplete="current-password"
            maxLength={1024}
            invalid={Boolean(passwordIssue)}
            describedBy={passwordIssue ? "password-error" : undefined}
            enterKeyHint="done"
          />
          {passwordIssue ? (
            <p id="password-error" mix={fieldErrorStyle}>
              {passwordIssue.message}
            </p>
          ) : null}

          {issues.length > 0 || formError ? <FocusError /> : null}

          <button type="submit" mix={[buttonStyle, focusRingStyle]}>
            Sign in
          </button>
        </form>

        <p mix={textStyle}>
          New here?{" "}
          <a
            href={routes.register.index.href()}
            mix={[linkStyle, focusRingStyle]}
          >
            Create an account
          </a>
        </p>
      </Shell>
    );
  };
}
