import type { Handle } from "remix/component";
import { css } from "remix/component";
import type { Issue } from "remix/data-schema";

import { roleLabel } from "../../data/rbac.ts";
import { routes } from "../../routes.ts";
import {
  buttonStyle,
  fieldErrorStyle,
  fieldStyle,
  focusRingStyle,
  formStyle,
  inputStyle,
  labelStyle,
  linkStyle,
  messageStyle,
  theme,
} from "../../ui/styles.ts";
import { AppShell, type AppShellProps } from "../app-shell.tsx";
import { FocusError } from "../public/focus-error.tsx";
import { FocusNotice } from "../public/focus-notice.tsx";

type PageProps = Omit<AppShellProps, "current" | "heading"> & {
  notice?: string;
};

export type OrganizationsPageProps = PageProps;
export type NewOrganizationPageProps = PageProps & {
  values?: { name: string };
  issues?: readonly Issue[];
  formError?: string;
};

const listStyle = css({
  margin: 0,
  padding: 0,
  listStyle: "none",
  display: "flex",
  flexDirection: "column",
  gap: theme.spacing["2"],
});

const listItemStyle = css({
  display: "flex",
  flexWrap: "wrap",
  alignItems: "center",
  justifyContent: "space-between",
  gap: theme.spacing["3"],
  padding: theme.spacing["3"],
  border: `${theme.border.width} solid ${theme.color["gray-500"]}`,
  borderRadius: theme.radius.md,
});

const inlineFormStyle = css({
  display: "flex",
  flexWrap: "wrap",
  alignItems: "center",
  gap: theme.spacing["2"],
});

const smallButtonStyle = css({
  minBlockSize: "2.75rem",
  paddingBlock: theme.spacing["2"],
  paddingInline: theme.spacing["3"],
  font: "inherit",
  fontSize: theme.font.controlSize,
  color: theme.color["gray-900"],
  background: theme.color.white,
  border: `${theme.border.width} solid ${theme.color["gray-500"]}`,
  borderRadius: theme.radius.md,
  cursor: "pointer",
  "&:hover": {
    background: `color-mix(in oklab, ${theme.color["gray-900"]} 6%, ${theme.color.white})`,
  },
});

interface NoticeProps {
  notice?: string;
}

function Notice(handle: Handle<NoticeProps>) {
  return () => {
    let notice = handle.props.notice;
    if (!notice) return null;

    return (
      <>
        <p
          role="status"
          data-flash-notice
          tabIndex={-1}
          data-tone="notice"
          mix={messageStyle}
        >
          {notice}
        </p>
        <FocusNotice />
      </>
    );
  };
}

interface FormErrorProps {
  formError?: string;
}

function FormError(handle: Handle<FormErrorProps>) {
  return () => {
    let formError = handle.props.formError;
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

export function OrganizationsPage(handle: Handle<OrganizationsPageProps>) {
  return () => {
    let props = handle.props;

    return (
      <AppShell
        {...props}
        current="organizations"
        title="Organizations — Remix Playground"
        heading="Organizations"
        intro="Switch between the organizations you belong to, or create a new one."
      >
        <Notice notice={props.notice} />
        <ul mix={listStyle}>
          {props.organizations.map((organization) => (
            <li key={organization.id} mix={listItemStyle}>
              <span>
                <strong>{organization.name}</strong>
                <br />
                <small>{roleLabel(organization.role)}</small>
              </span>
              <form
                method="post"
                action={routes.app.organizations.switch.href()}
                mix={inlineFormStyle}
              >
                <input
                  type="hidden"
                  name="_csrf"
                  value={props.csrfToken}
                  autoComplete="off"
                />
                <input
                  type="hidden"
                  name="organizationId"
                  value={organization.id}
                  autoComplete="off"
                />
                <button type="submit" mix={[smallButtonStyle, focusRingStyle]}>
                  {organization.id === props.organization.id
                    ? "Active"
                    : "Switch to"}
                </button>
              </form>
            </li>
          ))}
        </ul>
        <p mix={css({ margin: 0 })}>
          <a
            href={routes.app.organizations.newIndex.href()}
            mix={[linkStyle, focusRingStyle]}
          >
            Create an organization
          </a>
        </p>
      </AppShell>
    );
  };
}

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
          action={routes.app.organizations.newAction.href()}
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
