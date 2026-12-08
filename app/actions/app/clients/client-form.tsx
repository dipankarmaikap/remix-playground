import type { Handle } from "remix/component";
import { css } from "remix/component";
import type { Issue } from "remix/data-schema";

import { FormError } from "../../../ui/public/form-error.tsx";
import { button } from "../../../ui/button.ts";
import {
  fieldErrorStyle,
  fieldStyle,
  focusRingStyle,
  formStyle,
  inputStyle,
  labelStyle,
  theme,
} from "../../../ui/styles.ts";
import { FocusError } from "../../public/focus-error.tsx";

export interface ClientFormValues {
  name: string;
  email: string;
}

const actionsStyle = css({
  display: "flex",
  flexWrap: "wrap",
  alignItems: "center",
  gap: theme.spacing["2"],
});

function FormFields(
  handle: Handle<{ values?: ClientFormValues; issues?: readonly Issue[] }>,
) {
  return () => {
    let { values, issues } = handle.props;
    let nameIssue = issues?.find((issue) => issue.path?.[0] === "name");
    let emailIssue = issues?.find((issue) => issue.path?.[0] === "email");

    return (
      <>
        <div mix={fieldStyle}>
          <label htmlFor="client-name" mix={labelStyle}>
            Name <span aria-hidden="true">*</span>
          </label>
          <input
            id="client-name"
            name="name"
            type="text"
            autoComplete="off"
            required
            maxLength={80}
            defaultValue={values?.name}
            aria-invalid={nameIssue ? true : undefined}
            aria-describedby={nameIssue ? "client-name-error" : undefined}
            mix={[inputStyle, focusRingStyle]}
          />
          {nameIssue ? (
            <p id="client-name-error" mix={fieldErrorStyle}>
              {nameIssue.message}
            </p>
          ) : null}
        </div>
        <div mix={fieldStyle}>
          <label htmlFor="client-email" mix={labelStyle}>
            Email <span aria-hidden="true">*</span>
          </label>
          <input
            id="client-email"
            name="email"
            type="email"
            autoComplete="email"
            spellCheck={false}
            autoCorrect="off"
            autoCapitalize="none"
            required
            maxLength={254}
            defaultValue={values?.email}
            aria-invalid={emailIssue ? true : undefined}
            aria-describedby={emailIssue ? "client-email-error" : undefined}
            mix={[inputStyle, focusRingStyle]}
          />
          {emailIssue ? (
            <p id="client-email-error" mix={fieldErrorStyle}>
              {emailIssue.message}
            </p>
          ) : null}
        </div>
      </>
    );
  };
}

export interface ClientFormProps {
  action: string;
  cancelHref: string;
  csrfToken: string;
  submitLabel: string;
  /** Override for the update route, which posts through method override. */
  method?: "PUT";
  values?: ClientFormValues;
  issues?: readonly Issue[];
  formError?: string;
}

export function ClientForm(handle: Handle<ClientFormProps>) {
  return () => {
    let {
      action,
      cancelHref,
      csrfToken,
      submitLabel,
      method,
      values,
      issues,
      formError,
    } = handle.props;

    return (
      <form method="post" action={action} mix={formStyle}>
        {method ? (
          <input
            type="hidden"
            name="_method"
            value={method}
            autoComplete="off"
          />
        ) : null}
        <input
          type="hidden"
          name="_csrf"
          value={csrfToken}
          autoComplete="off"
        />
        <FormError formError={formError} />
        <FormFields values={values} issues={issues} />
        {issues?.length || formError ? <FocusError /> : null}
        <div mix={actionsStyle}>
          <button type="submit" mix={button()}>
            {submitLabel}
          </button>
          <a
            href={cancelHref}
            mix={button({ variant: "secondary", size: "sm" })}
          >
            Cancel
          </a>
        </div>
      </form>
    );
  };
}
