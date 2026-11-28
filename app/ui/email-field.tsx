import type { Handle } from "remix/component";
import type { Issue } from "remix/data-schema";

import {
  fieldErrorStyle,
  fieldStyle,
  focusRingStyle,
  inputStyle,
  labelStyle,
} from "./styles.ts";

export interface EmailFieldProps {
  value?: string;
  issue?: Issue;
}

export function EmailField(handle: Handle<EmailFieldProps>) {
  return () => {
    let { value, issue } = handle.props;
    let id = handle.id;
    let errorId = `${id}-error`;

    return (
      <div mix={fieldStyle}>
        <label htmlFor={id} mix={labelStyle}>
          Email <span aria-hidden="true">*</span>
        </label>
        <input
          id={id}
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
          aria-describedby={issue ? errorId : undefined}
          mix={[inputStyle, focusRingStyle]}
        />
        {issue ? (
          <p id={errorId} mix={fieldErrorStyle}>
            {issue.message}
          </p>
        ) : null}
      </div>
    );
  };
}
