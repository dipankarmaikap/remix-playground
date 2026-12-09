import type { Handle } from "remix/component";
import type { Issue } from "remix/data-schema";

import { routes } from "../../../../routes.ts";
import { FormError } from "../../../../ui/public/form-error.tsx";
import { Notice } from "../../../../ui/notice.tsx";
import { PageHeader } from "../../../../ui/page-header.tsx";
import {
  checkboxLabelStyle,
  checkboxStyle,
  formStyle,
  sectionHeadingStyle,
  sectionStyle,
} from "../../../../ui/styles.ts";
import { button } from "../../../../ui/button.ts";
import { FocusError } from "../../../public/focus-error.tsx";
import { AppShell, type AppShellProps } from "../../shell.tsx";
import { SettingsNav } from "../settings-nav.tsx";
import { NameField } from "../name-field.tsx";

type PageProps = Omit<AppShellProps, "current"> & {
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
      >
        <PageHeader
          heading="Settings"
          intro={`Settings for ${props.organization.name}.`}
        />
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
            <NameField
              id="organization-name"
              name="name"
              label="Name"
              defaultValue={props.values?.name ?? props.organization.name}
              issue={nameIssue}
            />
            {props.issues?.length || props.formError ? <FocusError /> : null}
            <button type="submit" mix={button()}>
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
              <label for="confirm-delete" mix={checkboxLabelStyle}>
                <input
                  id="confirm-delete"
                  type="checkbox"
                  name="confirm"
                  value="yes"
                  required
                  mix={checkboxStyle}
                />
                I understand this permanently removes the organization and its
                memberships
              </label>
              <button
                type="submit"
                mix={button({ variant: "danger", size: "sm" })}
              >
                Delete organization
              </button>
            </form>
          </section>
        ) : null}
      </AppShell>
    );
  };
}
