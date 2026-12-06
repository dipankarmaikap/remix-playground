import type { Handle } from "remix/component";
import type { Issue } from "remix/data-schema";

import {
  fieldErrorStyle,
  fieldStyle,
  focusRingStyle,
  inputStyle,
  labelStyle,
} from "../../../ui/styles.ts";

export interface NameFieldProps {
  id: string;
  name: string;
  label: string;
  defaultValue: string;
  autoComplete?: string;
  issue?: Issue;
}

export function NameField(handle: Handle<NameFieldProps>) {
  return () => {
    let { id, name, label, defaultValue, autoComplete, issue } = handle.props;
    let errorId = `${id}-error`;

    return (
      <div mix={fieldStyle}>
        <label for={id} mix={labelStyle}>
          {label} <span aria-hidden="true">*</span>
        </label>
        <input
          id={id}
          name={name}
          type="text"
          autoComplete={autoComplete}
          required
          maxLength={80}
          defaultValue={defaultValue}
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
