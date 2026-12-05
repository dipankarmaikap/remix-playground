import type { Handle } from "remix/component";
import type { Issue } from "remix/data-schema";

import { routes } from "../../../../routes.ts";
import { FormError } from "../../../../ui/public/form-error.tsx";
import { Notice } from "../../../../ui/notice.tsx";
import {
  buttonStyle,
  dangerButtonStyle,
  fieldErrorStyle,
  fieldStyle,
  focusRingStyle,
  formStyle,
  inputStyle,
  labelStyle,
  radioLabelStyle,
  radioStyle,
  sectionHeadingStyle,
  sectionStyle,
} from "../../../../ui/styles.ts";
import { FocusError } from "../../../public/focus-error.tsx";
import { AppShell, type AppShellProps } from "../../shell.tsx";
import { SettingsNav } from "../settings-nav.tsx";

type PageProps = Omit<AppShellProps, "current" | "heading"> & {
  notice?: string;
};

export type OrganizationSettingsPageProps = PageProps & {
  values?: { name: string };
  issues?: readonly Issue[];
  formError?: string;
  canDelete?: boolean;
};

export function OrganizationSettingsPage(
  handle: Handle<OrganizationSettingsPageProps>,
) {
  return () => {
    let props = handle.props;
    let nameIssue = props.issues?.find((issue) => issue.path?.[0] === "name");

    return (
      <AppShell
        {...props}
        current="settings"
        title="Organization settings — Remix Playground"
        heading="Settings"
        intro={`Settings for ${props.organization.name}.`}
      >
        <SettingsNav
          organizationId={props.organization.id}
          role={props.role}
          current="organization"
        />
        <Notice notice={props.notice} />
        <section mix={sectionStyle}>
          <h2 mix={sectionHeadingStyle}>Organization</h2>
          <form
            method="post"
            action={routes.app.settings.organization.action.href({
              organizationId: props.organization.id,
            })}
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
                required
                maxLength={80}
                defaultValue={props.values?.name ?? props.organization.name}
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
              Save changes
            </button>
          </form>
        </section>
        {props.canDelete ? (
          <section mix={sectionStyle}>
            <h2 mix={sectionHeadingStyle}>Delete organization</h2>
            <form
              method="post"
              action={routes.app.settings.organization.destroy.href({
                organizationId: props.organization.id,
              })}
              mix={formStyle}
            >
              <input
                type="hidden"
                name="_csrf"
                value={props.csrfToken}
                autoComplete="off"
              />
              <label for="confirm-delete" mix={radioLabelStyle}>
                <input
                  id="confirm-delete"
                  type="checkbox"
                  name="confirm"
                  value="yes"
                  required
                  mix={radioStyle}
                />
                I understand this permanently removes the organization and its
                memberships
              </label>
              <button type="submit" mix={[dangerButtonStyle, focusRingStyle]}>
                Delete organization
              </button>
            </form>
          </section>
        ) : null}
      </AppShell>
    );
  };
}
