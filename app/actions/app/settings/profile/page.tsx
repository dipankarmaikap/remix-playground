import type { Handle } from "remix/component";
import type { Issue } from "remix/data-schema";

import { routes } from "../../../../routes.ts";
import { FormError } from "../../../../ui/public/form-error.tsx";
import { Notice } from "../../../../ui/notice.tsx";
import {
  buttonStyle,
  detailRowStyle,
  detailsStyle,
  detailTermStyle,
  detailValueStyle,
  fieldErrorStyle,
  fieldStyle,
  focusRingStyle,
  formStyle,
  inputStyle,
  labelStyle,
  sectionHeadingStyle,
  sectionStyle,
} from "../../../../ui/styles.ts";
import { FocusError } from "../../../public/focus-error.tsx";
import { AppShell, type AppShellProps } from "../../shell.tsx";
import { SettingsNav } from "../settings-nav.tsx";

type PageProps = Omit<AppShellProps, "current" | "heading"> & {
  notice?: string;
};

export type ProfileSettingsPageProps = PageProps & {
  values?: { name: string };
  issues?: readonly Issue[];
  formError?: string;
};

export function ProfileSettingsPage(handle: Handle<ProfileSettingsPageProps>) {
  return () => {
    let props = handle.props;
    let nameIssue = props.issues?.find((issue) => issue.path?.[0] === "name");

    return (
      <AppShell
        {...props}
        current="settings"
        title="Profile settings — Remix Playground"
        heading="Settings"
        intro="Manage your personal account details."
      >
        <SettingsNav
          organizationId={props.organization.id}
          role={props.role}
          current="profile"
        />
        <Notice notice={props.notice} />
        <section mix={sectionStyle}>
          <h2 mix={sectionHeadingStyle}>Profile</h2>
          <form
            method="post"
            action={routes.app.settings.profile.action.href({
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
              <label for="profile-name" mix={labelStyle}>
                Name <span aria-hidden="true">*</span>
              </label>
              <input
                id="profile-name"
                name="name"
                type="text"
                autoComplete="name"
                required
                maxLength={80}
                defaultValue={props.values?.name ?? props.user.name}
                aria-invalid={nameIssue ? true : undefined}
                aria-describedby={nameIssue ? "profile-name-error" : undefined}
                mix={[inputStyle, focusRingStyle]}
              />
              {nameIssue ? (
                <p id="profile-name-error" mix={fieldErrorStyle}>
                  {nameIssue.message}
                </p>
              ) : null}
            </div>
            {props.issues?.length ? <FocusError /> : null}
            <button type="submit" mix={[buttonStyle, focusRingStyle]}>
              Save profile
            </button>
          </form>
        </section>
        <section mix={sectionStyle}>
          <h2 mix={sectionHeadingStyle}>Account</h2>
          <dl mix={detailsStyle}>
            <div mix={detailRowStyle}>
              <dt mix={detailTermStyle}>Email</dt>
              <dd mix={detailValueStyle}>{props.user.email}</dd>
            </div>
            <div mix={detailRowStyle}>
              <dt mix={detailTermStyle}>Member since</dt>
              <dd mix={detailValueStyle}>
                {new Date(props.user.created_at).toLocaleDateString()}
              </dd>
            </div>
          </dl>
        </section>
      </AppShell>
    );
  };
}
