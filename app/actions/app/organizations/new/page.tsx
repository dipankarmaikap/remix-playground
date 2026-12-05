import type { Handle } from "remix/component";
import type { Issue } from "remix/data-schema";

import { routes } from "../../../../routes.ts";
import { FormError } from "../../../../ui/public/form-error.tsx";
import {
  buttonStyle,
  fieldErrorStyle,
  fieldStyle,
  focusRingStyle,
  formStyle,
  inputStyle,
  labelStyle,
} from "../../../../ui/styles.ts";
import { FocusError } from "../../../public/focus-error.tsx";
import { AppShell, type AppShellProps } from "../../shell.tsx";

type PageProps = Omit<AppShellProps, "current" | "heading"> & {
  notice?: string;
};

export type NewOrganizationPageProps = PageProps & {
  values?: { name: string };
  issues?: readonly Issue[];
  formError?: string;
};

export function NewOrganizationPage(handle: Handle<NewOrganizationPageProps>) {
  return () => {
    let props = handle.props;
    let nameIssue = props.issues?.find((issue) => issue.path?.[0] === "name");

    return (
      <AppShell
        {...props}
        current="organizations"
        title="New organization — Remix Playground"
        heading="Create an organization"
        intro="You'll be the owner. Members can be invited afterwards."
      >
        <form
          method="post"
          action={routes.app.organizations.new.action.href()}
          mix={formStyle}
        >
          <input
            type="hidden"
            name="_csrf"
            value={props.csrfToken}
            autoComplete="off"
          />
          <FormError formError={props.formError} />
          <div mix={fieldStyle}>
            <label for="organization-name" mix={labelStyle}>
              Name <span aria-hidden="true">*</span>
            </label>
            <input
              id="organization-name"
              name="name"
              type="text"
              autoComplete="organization"
              required
              maxLength={80}
              defaultValue={props.values?.name}
              aria-invalid={nameIssue ? true : undefined}
              aria-describedby={
                nameIssue ? "organization-name-error" : undefined
              }
              mix={[inputStyle, focusRingStyle]}
            />
            {nameIssue ? (
              <p id="organization-name-error" mix={fieldErrorStyle}>
                {nameIssue.message}
              </p>
            ) : null}
          </div>
          {props.issues?.length ? <FocusError /> : null}
          <button type="submit" mix={[buttonStyle, focusRingStyle]}>
            Create organization
          </button>
        </form>
      </AppShell>
    );
  };
}
