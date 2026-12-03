import type { Handle } from "remix/component";
import { css } from "remix/component";
import type { Issue } from "remix/data-schema";

import type { MemberRow } from "../../../../data/memberships.ts";
import {
  canManageRole,
  hasPermission,
  roleLabel,
} from "../../../../data/rbac.ts";
import type { Invitation } from "../../../../data/tables.ts";
import { routes } from "../../../../routes.ts";
import { EmailField } from "../../../../ui/email-field.tsx";
import { FormError } from "../../../../ui/form-error.tsx";
import { Notice } from "../../../../ui/notice.tsx";
import {
  buttonStyle,
  dangerButtonStyle,
  fieldErrorStyle,
  fieldsetStyle,
  focusRingStyle,
  formStyle,
  inlineFormStyle,
  legendStyle,
  linkStyle,
  listItemStyle,
  listStyle,
  radioLabelStyle,
  radioStyle,
  sectionHeadingStyle,
  sectionStyle,
  selectStyle,
  smallButtonStyle,
  textStyle,
  theme,
} from "../../../../ui/styles.ts";
import { FocusError } from "../../../public/focus-error.tsx";
import { AppShell, type AppShellProps } from "../../shell.tsx";
import { SettingsNav } from "../settings-nav.tsx";

type PageProps = Omit<AppShellProps, "current" | "heading"> & {
  notice?: string;
};

export type MembersPageProps = PageProps & {
  members: MemberRow[];
  invitations: Invitation[];
  inviteUrl?: string;
  issues?: readonly Issue[];
  formError?: string;
  values?: { email: string; role: string };
  canInvite: boolean;
  canManage: boolean;
  canAssignOwner: boolean;
};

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

export function MembersPage(handle: Handle<MembersPageProps>) {
  return () => {
    let props = handle.props;
    let emailIssue = props.issues?.find((issue) => issue.path?.[0] === "email");
    let roleIssue = props.issues?.find((issue) => issue.path?.[0] === "role");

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
                              action={routes.app.settings.members.memberRole.href(
                                {
                                  organizationId: props.organization.id,
                                  userId: member.id,
                                },
                              )}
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
                              action={routes.app.settings.members.memberRemove.href(
                                {
                                  organizationId: props.organization.id,
                                  userId: member.id,
                                },
                              )}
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
              action={routes.app.settings.members.invite.href({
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
              <EmailField issue={emailIssue} value={props.values?.email} />
              <fieldset
                mix={fieldsetStyle}
                aria-invalid={roleIssue ? true : undefined}
                aria-describedby={roleIssue ? "invite-role-error" : undefined}
              >
                <legend mix={legendStyle}>Role</legend>
                <label for="invite-role-admin" mix={radioLabelStyle}>
                  <input
                    id="invite-role-admin"
                    type="radio"
                    name="role"
                    value="admin"
                    defaultChecked={
                      !props.values?.role || props.values.role === "admin"
                    }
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
                    defaultChecked={props.values?.role === "member"}
                    mix={radioStyle}
                  />
                  Member
                </label>
                {roleIssue ? (
                  <p id="invite-role-error" mix={fieldErrorStyle}>
                    {roleIssue.message}
                  </p>
                ) : null}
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
                      action={routes.app.settings.members.invitationCancel.href(
                        {
                          organizationId: props.organization.id,
                          invitationId: invitation.id,
                        },
                      )}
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
