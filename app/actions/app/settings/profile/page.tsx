import type { Handle } from "remix/component";
import { css } from "remix/component";
import type { Issue } from "remix/data-schema";

import { roleLabel } from "../../../../data/rbac.ts";
import { routes } from "../../../../routes.ts";
import { FormError } from "../../../../ui/public/form-error.tsx";
import { Notice } from "../../../../ui/notice.tsx";
import { PageHeader } from "../../../../ui/page-header.tsx";
import {
  detailTermStyle,
  detailValueStyle,
  focusRingStyle,
  formStyle,
  linkStyle,
  sectionHeadingStyle,
  theme,
} from "../../../../ui/styles.ts";
import { Avatar } from "../../../../ui/avatar.tsx";
import { button } from "../../../../ui/button.ts";
import { FocusError } from "../../../public/focus-error.tsx";
import { AppShell, type AppShellProps } from "../../shell.tsx";
import { SettingsNav } from "../settings-nav.tsx";
import { NameField } from "../name-field.tsx";

type PageProps = Omit<AppShellProps, "current"> & {
  notice?: string;
};

export type ProfileSettingsPageProps = PageProps & {
  values?: { name: string };
  issues?: readonly Issue[];
  formError?: string;
};

// The two-column layout adapts to this wrapper's inline size, not the
// viewport: inside the shell panel the columns stack long before the
// viewport reaches the small breakpoint.
const settingsWrapperStyle = css({
  containerType: "inline-size",
});

const settingsGridStyle = css({
  display: "grid",
  gridTemplateColumns: "minmax(0, 1fr) 20rem",
  gap: theme.spacing["8"],
  "@container (width < 42rem)": {
    "&": {
      gridTemplateColumns: "minmax(0, 1fr)",
    },
  },
});

const sectionDescStyle = css({
  margin: 0,
  marginBlockStart: theme.spacing["1.5"],
  color: theme.color["gray-600"],
  textWrap: "pretty",
});

const profileFormStyle = css({
  maxInlineSize: "32rem",
  marginBlockStart: theme.spacing["6"],
});

const actionsStyle = css({
  display: "flex",
  flexWrap: "wrap",
  gap: theme.spacing["3"],
});

const accountStyle = css({
  borderInlineStart: `${theme.border.width} solid ${theme.color["gray-200"]}`,
  paddingInlineStart: theme.spacing["8"],
  "@container (width < 42rem)": {
    "&": {
      borderInlineStart: 0,
      paddingInlineStart: 0,
      borderBlockStart: `${theme.border.width} solid ${theme.color["gray-200"]}`,
      paddingBlockStart: theme.spacing["8"],
    },
  },
});

const identityStyle = css({
  display: "flex",
  alignItems: "center",
  gap: theme.spacing["3"],
  marginBlockStart: theme.spacing["5"],
  minInlineSize: 0,
});

const identityTextStyle = css({
  minInlineSize: 0,
});

const identityNameStyle = css({
  display: "block",
  fontWeight: theme.font.weight.semibold,
  overflowWrap: "anywhere",
});

const identityEmailStyle = css({
  display: "block",
  color: theme.color["gray-600"],
  fontSize: theme.font.size.sm,
  overflowWrap: "anywhere",
});

const metaListStyle = css({
  margin: 0,
  marginBlockStart: theme.spacing["5"],
  display: "flex",
  flexDirection: "column",
});

const metaRowStyle = css({
  display: "flex",
  flexDirection: "column",
  gap: theme.spacing["0.5"],
  paddingBlock: theme.spacing["3"],
  borderBlockEnd: `${theme.border.width} solid ${theme.color["gray-200"]}`,
  "&:first-child": {
    paddingBlockStart: 0,
  },
  "&:last-child": {
    borderBlockEnd: 0,
    paddingBlockEnd: 0,
  },
});

const accountLinkStyle = css({
  margin: 0,
  marginBlockStart: theme.spacing["5"],
});

function formatMemberSince(value: string): string {
  let date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Unknown"
    : new Intl.DateTimeFormat(undefined, {
        day: "numeric",
        month: "long",
        year: "numeric",
      }).format(date);
}

export function ProfileSettingsPage(handle: Handle<ProfileSettingsPageProps>) {
  return () => {
    let props = handle.props;
    let organizationId = props.organization.id;
    let nameIssue = props.issues?.find((issue) => issue.path?.[0] === "name");

    return (
      <AppShell
        {...props}
        current="settings"
        title="Profile settings — Remix Playground"
      >
        <PageHeader
          heading="Settings"
          intro="Manage your personal account details."
        />
        <SettingsNav
          organizationId={organizationId}
          role={props.role}
          current="profile"
        />
        <Notice notice={props.notice} />
        <div mix={settingsWrapperStyle}>
          <div mix={settingsGridStyle}>
            <section aria-labelledby="profile-heading">
              <h2 id="profile-heading" mix={sectionHeadingStyle}>
                Profile
              </h2>
              <p mix={sectionDescStyle}>
                This is how you appear across the workspace.
              </p>
              <form
                method="post"
                action={routes.app.settings.profile.action.href({
                  organizationId,
                })}
                aria-labelledby="profile-heading"
                mix={[formStyle, profileFormStyle]}
              >
                <input
                  type="hidden"
                  name="_csrf"
                  value={props.csrfToken}
                  autoComplete="off"
                />
                <FormError formError={props.formError} />
                <NameField
                  id="profile-name"
                  name="name"
                  label="Name"
                  autoComplete="name"
                  defaultValue={props.values?.name ?? props.user.name}
                  issue={nameIssue}
                />
                {props.issues?.length || props.formError ? (
                  <FocusError />
                ) : null}
                <div mix={actionsStyle}>
                  <button type="submit" mix={button()}>
                    Save changes
                  </button>
                  <a
                    href={routes.app.settings.profile.index.href({
                      organizationId,
                    })}
                    mix={button({ variant: "secondary" })}
                  >
                    Cancel
                  </a>
                </div>
              </form>
            </section>

            <aside aria-labelledby="account-heading" mix={accountStyle}>
              <h2 id="account-heading" mix={sectionHeadingStyle}>
                Account
              </h2>
              <p mix={sectionDescStyle}>Your account details.</p>

              <div mix={identityStyle}>
                <Avatar name={props.user.name} />
                <span mix={identityTextStyle}>
                  <span mix={identityNameStyle}>{props.user.name}</span>
                  <span mix={identityEmailStyle}>{props.user.email}</span>
                </span>
              </div>

              <dl mix={metaListStyle}>
                <div mix={metaRowStyle}>
                  <dt mix={detailTermStyle}>Member since</dt>
                  <dd mix={detailValueStyle}>
                    {formatMemberSince(props.user.created_at)}
                  </dd>
                </div>
                <div mix={metaRowStyle}>
                  <dt mix={detailTermStyle}>Role</dt>
                  <dd mix={detailValueStyle}>{roleLabel(props.role)}</dd>
                </div>
                <div mix={metaRowStyle}>
                  <dt mix={detailTermStyle}>Organization</dt>
                  <dd mix={detailValueStyle}>{props.organization.name}</dd>
                </div>
              </dl>

              <p mix={accountLinkStyle}>
                <a
                  href={routes.app.settings.security.index.href({
                    organizationId,
                  })}
                  mix={[linkStyle, focusRingStyle]}
                >
                  Manage active sessions
                </a>
              </p>
            </aside>
          </div>
        </div>
      </AppShell>
    );
  };
}
