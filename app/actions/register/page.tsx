import type { Handle } from "remix/component";
import type { Issue } from "remix/data-schema";

import {
  buttonStyle,
  fieldErrorStyle,
  fieldStyle,
  focusRingStyle,
  formStyle,
  inputStyle,
  labelStyle,
  linkStyle,
  messageStyle,
  textStyle,
} from "../../ui/styles.ts";
import { Shell } from "../shell.tsx";
import { routes } from "../../routes.ts";
import { EmailField } from "../../ui/email-field.tsx";
import { FocusError } from "../public/focus-error.tsx";
import { PasswordField } from "../public/password-field.tsx";

export interface RegisterPageProps {
  csrfToken: string;
  values?: { name: string; email: string };
  issues?: readonly Issue[];
  formError?: string;
}

export function RegisterPage(handle: Handle<RegisterPageProps>) {
  return () => {
    let { csrfToken, values, issues = [], formError } = handle.props;
    let nameIssue = issues.find((issue) => issue.path?.[0] === "name");
    let emailIssue = issues.find((issue) => issue.path?.[0] === "email");
    let passwordIssue = issues.find((issue) => issue.path?.[0] === "password");

    return (
      <Shell
        title="Create account — Remix Playground"
        heading="Create account"
        intro="One name, your email, and a password — then you're in."
      >
        <p mix={textStyle}>
          Fields marked <span aria-hidden="true">*</span> are required.
        </p>

        <form
          method="post"
          action={routes.register.action.href()}
          mix={formStyle}
        >
          <input
            type="hidden"
            name="_csrf"
            value={csrfToken}
            autoComplete="off"
          />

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
              aria-describedby={nameIssue ? "name-error" : undefined}
              mix={[inputStyle, focusRingStyle]}
            />
            {nameIssue ? (
              <p id="name-error" mix={fieldErrorStyle}>
                {nameIssue.message}
              </p>
            ) : null}
          </div>

          <EmailField value={values?.email} issue={emailIssue} />

          <PasswordField
            id="password"
            name="password"
            label="Password"
            autocomplete="new-password"
            hint="At least 8 characters. Your browser can generate a strong one for you."
            minLength={8}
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
            Create account
          </button>
        </form>

        <p mix={textStyle}>
          Already have an account?{" "}
          <a href={routes.login.index.href()} mix={[linkStyle, focusRingStyle]}>
            Sign in
          </a>
        </p>
      </Shell>
    );
  };
}
