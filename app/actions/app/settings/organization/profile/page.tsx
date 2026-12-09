import type { Handle } from "remix/component";
import { css } from "remix/component";
import type { Issue } from "remix/data-schema";

import { routes } from "../../../../../routes.ts";
import { FormError } from "../../../../../ui/public/form-error.tsx";
import { Notice } from "../../../../../ui/notice.tsx";
import { PageHeader } from "../../../../../ui/page-header.tsx";
import { theme } from "../../../../../ui/styles.ts";
import { button } from "../../../../../ui/button.ts";
import { FocusError } from "../../../../public/focus-error.tsx";
import { AppShell, type AppShellProps } from "../../../shell.tsx";
import { NameField } from "../../name-field.tsx";
import { SettingsNav } from "../../settings-nav.tsx";
import { OrganizationLayout } from "../layout.tsx";

type PageProps = Omit<AppShellProps, "current"> & {
  notice?: string;
};

export type OrganizationSettingsPageProps = PageProps & {
  values?: { name: string };
  issues?: readonly Issue[];
  formError?: string;
  canDelete?: boolean;
};

const headingStyle = css({
  margin: 0,
  fontSize: theme.font.size.lg,
  fontWeight: theme.font.weight.semibold,
  lineHeight: theme.font.lineHeight.tight,
  letterSpacing: "-0.01em",
});

const sectionDescStyle = css({
  margin: `${theme.spacing["1.5"]} 0 0`,
  color: theme.color["gray-600"],
  textWrap: "pretty",
});

const formStyle = css({
  display: "flex",
  flexDirection: "column",
  gap: theme.spacing["5"],
  maxInlineSize: "32rem",
  marginBlockStart: theme.spacing["6"],
});

const actionsStyle = css({
  display: "flex",
  flexWrap: "wrap",
  gap: theme.spacing["3"],
  marginBlockStart: theme.spacing["0.5"],
});

const dangerSectionStyle = css({
  marginBlockStart: "2.5rem",
  paddingBlockStart: theme.spacing["8"],
  borderBlockStart: `${theme.border.width} solid ${theme.color["gray-200"]}`,
});

const confirmLabelStyle = css({
  display: "flex",
  alignItems: "flex-start",
  gap: theme.spacing["2"],
  cursor: "pointer",
});

const confirmCheckboxStyle = css({
  flex: "none",
  inlineSize: "1.15rem",
  blockSize: "1.15rem",
  margin: "0.2rem 0 0",
  accentColor: theme.color["blue-600"],
  cursor: "pointer",
});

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

        <OrganizationLayout
          organizationId={props.organization.id}
          current="profile"
        >
          <section aria-labelledby="org-profile-heading">
            <h2 id="org-profile-heading" mix={headingStyle}>
              Profile
            </h2>
            <p mix={sectionDescStyle}>
              How {props.organization.name} appears to its members.
            </p>
            <form
              method="post"
              action={routes.app.settings.organization.profile.action.href({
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
              <div mix={actionsStyle}>
                <button type="submit" mix={button()}>
                  Save changes
                </button>
              </div>
            </form>
          </section>

          {props.canDelete ? (
            <section
              aria-labelledby="delete-org-heading"
              mix={dangerSectionStyle}
            >
              <h2 id="delete-org-heading" mix={headingStyle}>
                Delete organization
              </h2>
              <form
                method="post"
                action={routes.app.settings.organization.profile.destroy.href({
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
                <label for="confirm-delete" mix={confirmLabelStyle}>
                  <input
                    id="confirm-delete"
                    type="checkbox"
                    name="confirm"
                    value="yes"
                    required
                    mix={confirmCheckboxStyle}
                  />
                  <span>
                    I understand this permanently removes the organization and
                    its memberships
                  </span>
                </label>
                <div>
                  <button type="submit" mix={button({ variant: "danger" })}>
                    Delete organization
                  </button>
                </div>
              </form>
            </section>
          ) : null}
        </OrganizationLayout>
      </AppShell>
    );
  };
}
