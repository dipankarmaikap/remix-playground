import type { Handle } from "remix/component";
import { css } from "remix/component";
import type { Issue } from "remix/data-schema";

import type { MemberRow } from "../../data/memberships.ts";
import { canManageRole, roleLabel } from "../../data/rbac.ts";
import type { Invitation } from "../../data/tables.ts";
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
  textStyle,
  theme,
} from "../../ui/styles.ts";
import { AppShell, type AppShellProps } from "../app-shell.tsx";
import { EmailField } from "../../ui/email-field.tsx";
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
export type MembersPageProps = PageProps & {
  members: MemberRow[];
  invitations: Invitation[];
  inviteUrl?: string;
  issues?: readonly Issue[];
  formError?: string;
  canInvite: boolean;
  canManage: boolean;
  canAssignOwner: boolean;
};
export type OrganizationSettingsPageProps = PageProps & {
  values?: { name: string };
  issues?: readonly Issue[];
  formError?: string;
  canDelete?: boolean;
};

const sectionStyle = css({
  display: "flex",
  flexDirection: "column",
  gap: theme.spacing["3"],
});

const sectionHeadingStyle = css({
  margin: 0,
  fontSize: theme.font.size.lg,
  lineHeight: theme.font.lineHeight.tight,
});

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

const dangerButtonStyle = css({
  minBlockSize: "2.75rem",
  paddingBlock: theme.spacing["2"],
  paddingInline: theme.spacing["3"],
  font: "inherit",
  fontSize: theme.font.controlSize,
  color: theme.color["red-600"],
  background: theme.color.white,
  border: `${theme.border.width} solid ${theme.color["red-600"]}`,
  borderRadius: theme.radius.md,
  cursor: "pointer",
  "&:hover": {
    background: `color-mix(in oklab, ${theme.color["red-600"]} 8%, ${theme.color.white})`,
  },
});

const selectStyle = css({
  minBlockSize: "2.75rem",
  paddingBlock: theme.spacing["2"],
  paddingInline: theme.spacing["3"],
  font: "inherit",
  fontSize: theme.font.controlSize,
  color: theme.color["gray-900"],
  background: theme.color.white,
  border: `${theme.border.width} solid ${theme.color["gray-500"]}`,
  borderRadius: theme.radius.md,
});

const radioStyle = css({
  inlineSize: "1.15rem",
  blockSize: "1.15rem",
  accentColor: theme.color["blue-600"],
});

const radioLabelStyle = css({
  display: "inline-flex",
  alignItems: "center",
  gap: theme.spacing["2"],
});

const fieldsetStyle = css({
  margin: 0,
  padding: 0,
  border: 0,
  display: "flex",
  flexDirection: "column",
  gap: theme.spacing["2"],
});

const legendStyle = css({
  padding: 0,
  fontWeight: theme.font.weight.semibold,
});

const linkTextStyle = css({
  margin: 0,
  overflowWrap: "anywhere",
  fontSize: theme.font.size.sm,
});

// The wrapper is a scroll container and the query container for the stacked
// layout. Focusable so keyboard users can scroll a wide table horizontally.
const tableWrapperStyle = css({
  overflow: "auto",
  maxInlineSize: "100%",
  maxBlockSize: "min(32rem, 70vh)",
  containerType: "inline-size",
  border: `${theme.border.width} solid ${theme.color["gray-500"]}`,
  borderRadius: theme.radius.md,
});

const tableStyle = css({
  inlineSize: "100%",
  borderCollapse: "separate",
  borderSpacing: 0,
  "--label-2": '"Email"',
  "--label-3": '"Role"',
  "--label-4": '"Actions"',
  "& caption": {
    padding: theme.spacing["3"],
    textAlign: "left",
    fontSize: theme.font.size.xs,
    color: theme.color["gray-600"],
  },
  "& th, & td": {
    padding: theme.spacing["3"],
    textAlign: "start",
    borderBlockEnd: `${theme.border.width} solid ${theme.color["gray-200"]}`,
    whiteSpace: "nowrap",
  },
  "& thead": {
    position: "sticky",
    insetBlockStart: 0,
    zIndex: 1,
    background: theme.color.white,
  },
  "& tbody th": {
    position: "sticky",
    insetInlineStart: 0,
    zIndex: 1,
    background: theme.color.white,
  },
  "@container (width < 600px)": {
    "&, & thead, & tbody, & tr, & th, & td": { display: "block" },
    "& thead": { display: "none" },
    "& tr": {
      marginBlockEnd: theme.spacing["3"],
      borderBlockEnd: `${theme.border.width} solid ${theme.color["gray-500"]}`,
    },
    "& tbody th": {
      position: "sticky",
      insetBlockStart: 0,
      zIndex: 2,
      background: theme.color["gray-100"],
    },
    "& td:nth-child(2)::before": { content: "var(--label-2) ': '" },
    "& td:nth-child(3)::before": { content: "var(--label-3) ': '" },
    "& td:nth-child(4)::before": { content: "var(--label-4) ': '" },
    "& td": { whiteSpace: "normal" },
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
                action={routes.organizations.switch.href()}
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
            href={routes.organizations.newIndex.href()}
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
          action={routes.organizations.newAction.href()}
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

export function MembersPage(handle: Handle<MembersPageProps>) {
  return () => {
    let props = handle.props;
    let emailIssue = props.issues?.find((issue) => issue.path?.[0] === "email");

    return (
      <AppShell
        {...props}
        current="members"
        title="Members — Remix Playground"
        heading="Members"
        intro={`People in ${props.organization.name}.`}
      >
        <Notice notice={props.notice} />
        {props.inviteUrl ? (
          <section mix={sectionStyle}>
            <h2 mix={sectionHeadingStyle}>Invitation link</h2>
            <p mix={textStyle}>
              Copy this link and send it to the invitee. It expires in 7 days.
            </p>
            <p mix={linkTextStyle}>
              <a href={props.inviteUrl} mix={[linkStyle, focusRingStyle]}>
                {props.inviteUrl}
              </a>
            </p>
          </section>
        ) : null}

        <section mix={sectionStyle}>
          <h2 mix={sectionHeadingStyle}>People</h2>
          <div
            role="region"
            aria-labelledby="members-table-caption"
            tabIndex={0}
            mix={[tableWrapperStyle, focusRingStyle]}
          >
            <table mix={tableStyle}>
              <caption id="members-table-caption">
                Members and their organization roles
              </caption>
              <thead>
                <tr>
                  <th scope="col">Member</th>
                  <th scope="col">Email</th>
                  <th scope="col">Role</th>
                  <th scope="col">Actions</th>
                </tr>
              </thead>
              <tbody>
                {props.members.map((member) => {
                  let canManageMember =
                    props.canManage && canManageRole(props.role, member.role);

                  return (
                    <tr key={member.id}>
                      <th scope="row">{member.name}</th>
                      <td>{member.email}</td>
                      <td>{roleLabel(member.role)}</td>
                      <td>
                        {canManageMember ? (
                          <div mix={inlineFormStyle}>
                            <form
                              method="post"
                              action={routes.organizations.memberRole.href({
                                organizationId: props.organization.id,
                                userId: member.id,
                              })}
                              mix={inlineFormStyle}
                            >
                              <input
                                type="hidden"
                                name="_csrf"
                                value={props.csrfToken}
                                autoComplete="off"
                              />
                              <label
                                for={`role-${member.id}`}
                                mix={fieldErrorStyle}
                              >
                                Role
                              </label>
                              <select
                                id={`role-${member.id}`}
                                name="role"
                                defaultValue={member.role}
                                mix={[selectStyle, focusRingStyle]}
                              >
                                {props.canAssignOwner ? (
                                  <option value="owner">Owner</option>
                                ) : null}
                                <option value="admin">Admin</option>
                                <option value="member">Member</option>
                              </select>
                              <button
                                type="submit"
                                mix={[smallButtonStyle, focusRingStyle]}
                              >
                                Save
                              </button>
                            </form>
                            <form
                              method="post"
                              action={routes.organizations.memberRemove.href({
                                organizationId: props.organization.id,
                                userId: member.id,
                              })}
                            >
                              <input
                                type="hidden"
                                name="_csrf"
                                value={props.csrfToken}
                                autoComplete="off"
                              />
                              <button
                                type="submit"
                                mix={[dangerButtonStyle, focusRingStyle]}
                              >
                                Remove
                              </button>
                            </form>
                          </div>
                        ) : (
                          "—"
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        {props.canInvite ? (
          <section mix={sectionStyle}>
            <h2 mix={sectionHeadingStyle}>Invite a member</h2>
            <form
              method="post"
              action={routes.organizations.invite.href({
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
              <EmailField issue={emailIssue} />
              <fieldset mix={fieldsetStyle}>
                <legend mix={legendStyle}>Role</legend>
                <label for="invite-role-admin" mix={radioLabelStyle}>
                  <input
                    id="invite-role-admin"
                    type="radio"
                    name="role"
                    value="admin"
                    defaultChecked
                    mix={radioStyle}
                  />
                  Admin
                </label>
                <label for="invite-role-member" mix={radioLabelStyle}>
                  <input
                    id="invite-role-member"
                    type="radio"
                    name="role"
                    value="member"
                    mix={radioStyle}
                  />
                  Member
                </label>
              </fieldset>
              {props.issues?.length ? <FocusError /> : null}
              <button type="submit" mix={[buttonStyle, focusRingStyle]}>
                Create invitation
              </button>
            </form>
          </section>
        ) : null}

        {props.invitations.length > 0 ? (
          <section mix={sectionStyle}>
            <h2 mix={sectionHeadingStyle}>Pending invitations</h2>
            <ul mix={listStyle}>
              {props.invitations.map((invitation) => (
                <li key={invitation.id} mix={listItemStyle}>
                  <span>
                    <strong>{invitation.email}</strong>
                    <br />
                    <small>
                      {roleLabel(invitation.role)} · Expires{" "}
                      {new Date(invitation.expires_at).toLocaleDateString()}
                    </small>
                  </span>
                  {props.canInvite ? (
                    <form
                      method="post"
                      action={routes.organizations.invitationCancel.href({
                        organizationId: props.organization.id,
                        invitationId: invitation.id,
                      })}
                    >
                      <input
                        type="hidden"
                        name="_csrf"
                        value={props.csrfToken}
                        autoComplete="off"
                      />
                      <button
                        type="submit"
                        mix={[smallButtonStyle, focusRingStyle]}
                      >
                        Cancel invitation
                      </button>
                    </form>
                  ) : null}
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        <p mix={css({ margin: 0 })}>
          <a
            href={routes.organizations.settingsIndex.href({
              organizationId: props.organization.id,
            })}
            mix={[linkStyle, focusRingStyle]}
          >
            Organization settings
          </a>
        </p>
      </AppShell>
    );
  };
}

export function OrganizationSettingsPage(
  handle: Handle<OrganizationSettingsPageProps>,
) {
  return () => {
    let props = handle.props;
    let nameIssue = props.issues?.find((issue) => issue.path?.[0] === "name");

    return (
      <AppShell
        {...props}
        current="organizations"
        title="Organization settings — Remix Playground"
        heading="Organization settings"
        intro={`Settings for ${props.organization.name}.`}
      >
        <Notice notice={props.notice} />
        <form
          method="post"
          action={routes.organizations.settingsAction.href({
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
        {props.canDelete ? (
          <section mix={sectionStyle}>
            <h2 mix={sectionHeadingStyle}>Delete organization</h2>
            <form
              method="post"
              action={routes.organizations.delete.href({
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
