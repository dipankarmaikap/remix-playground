import type { Handle } from 'remix/component'
import type { Issue } from 'remix/data-schema'

import { fieldErrorStyle, fieldStyle, inputStyle, labelStyle } from './styles.ts'

export interface EmailFieldProps {
  value?: string
  issue?: Issue
}

// Shared markup for the login and register email fields. Labels, autofill
// hints and error ids are identical on both forms; only the submitted value
// and the validation issue differ.
export function EmailField(handle: Handle<EmailFieldProps>) {
  return () => {
    let { value, issue } = handle.props

    return (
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
          maxLength={254}
          required
          defaultValue={value}
          aria-invalid={issue ? true : undefined}
          aria-describedby={issue ? 'email-error' : undefined}
          mix={inputStyle}
        />
        {issue ? (
          <p id="email-error" mix={fieldErrorStyle}>
            {issue.message}
          </p>
        ) : null}
      </div>
    )
  }
}
