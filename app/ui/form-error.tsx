import type { Handle } from "remix/component";

import { FocusError } from "../actions/public/focus-error.tsx";
import { messageStyle } from "./styles.ts";

export interface FormErrorProps {
  formError?: string;
}

export function FormError(handle: Handle<FormErrorProps>) {
  return () => {
    let { formError } = handle.props;
    if (!formError) return null;

    return (
      <p
        role="alert"
        data-form-error
        tabIndex={-1}
        data-tone="error"
        mix={messageStyle}
      >
        {formError}
      </p>
    );
  };
}
