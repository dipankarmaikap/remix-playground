import type { Handle } from "remix/component";
import { css } from "remix/component";
import type { Issue } from "remix/data-schema";

import type { MemberRow } from "../../data/memberships.ts";
import { canManageRole, hasPermission, roleLabel } from "../../data/rbac.ts";
import type { Invitation } from "../../data/tables.ts";
import { routes } from "../../routes.ts";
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
  linkStyle,
  media,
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

export type ProfileSettingsPageProps = PageProps & {
  values?: { name: string };
  issues?: readonly Issue[];
  formError?: string;
};

export type OrganizationSettingsPageProps = PageProps & {
  values?: { name: string };
  issues?: readonly Issue[];
  formError?: string;
  canDelete?: boolean;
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

const settingsNavStyle = css({
  display: "flex",
  flexWrap: "wrap",
  gap: theme.spacing["2"],
  margin: 0,
  padding: 0,
  listStyle: "none",
  borderBlockEnd: `${theme.border.width} solid ${theme.color["gray-200"]}`,
});

const settingsNavLinkStyle = css({
  display: "inline-block",
  paddingBlock: theme.spacing["2"],
  paddingInline: theme.spacing["3"],
  color: theme.color["gray-900"],
  textDecoration: "none",
  borderRadius: `${theme.radius.md} ${theme.radius.md} 0 0`,
  borderBlockEnd: `2px solid transparent`,
  marginBlockEnd: "-1px",
  "&:hover": {
    background: `color-mix(in oklab, ${theme.color["gray-900"]} 6%, ${theme.color.white})`,
  },
  '&[aria-current="page"]': {
    fontWeight: theme.font.weight.semibold,
    borderBlockEndColor: theme.color["blue-600"],
    background: `color-mix(in oklab, ${theme.color["gray-500"]} 10%, ${theme.color.white})`,
  },
  [media.forcedColors]: {
    '&[aria-current="page"]': {
      color: "CanvasText",
      background: "Canvas",
      borderBlockEndColor: "Highlight",
    },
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

interface SettingsNavProps {
  organizationId: string;
  role: string;
  current: "profile" | "organization" | "members";
}

function SettingsNav(handle: Handle<SettingsNavProps>) {
  return () => {
    let { organizationId, role, current } = handle.props;
    let sections = [
      {
        id: "profile" as const,
        label: "Profile",
        href: routes.app.settings.profile.href({ organizationId }),
        show: true,
      },
      {
        id: "organization" as const,
        label: "Organization",
        href: routes.app.settings.organization.href({ organizationId }),
        show: hasPermission(role, "organization:update"),
      },
      {
        id: "members" as const,
        label: "Members",
        href: routes.app.settings.members.href({ organizationId }),
        show: true,
      },
    ].filter((section) => section.show);

    return (
      <nav aria-label="Settings">
        <ul mix={settingsNavStyle}>
          {sections.map((section) => (
            <li key={section.id}>
              <a
                href={section.href}
                aria-current={current === section.id ? "page" : undefined}
                mix={[settingsNavLinkStyle, focusRingStyle]}
              >
                {section.label}
              </a>
            </li>
          ))}
        </ul>
      </nav>
    );
  };
}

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
            action={routes.app.settings.profileAction.href({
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
            action={routes.app.settings.organizationAction.href({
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
              action={routes.app.settings.organizationDelete.href({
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

export function MembersPage(handle: Handle<MembersPageProps>) {
  return () => {
    let props = handle.props;
    let emailIssue = props.issues?.find((issue) => issue.path?.[0] === "email");

    return (
      <AppShell
        {...props}
        current="settings"
        title="Members — Remix Playground"
        heading="Settings"
        intro={`People in ${props.organization.name}.`}
      >
        <SettingsNav
          organizationId={props.organization.id}
          role={props.role}
          current="members"
        />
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
                              action={routes.app.settings.memberRole.href({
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
                              action={routes.app.settings.memberRemove.href({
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
              action={routes.app.settings.invite.href({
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
                      action={routes.app.settings.invitationCancel.href({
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
      </AppShell>
    );
  };
}
