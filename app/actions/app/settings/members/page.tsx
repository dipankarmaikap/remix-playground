import type { Handle } from "remix/component";
import { css } from "remix/component";
import type { Issue } from "remix/data-schema";

import type { MemberRow } from "../../../../data/memberships.ts";
import {
  canManageRole,
  hasPermission,
  roleLabel,
} from "../../../../data/rbac.ts";
import type { PendingInvitation } from "../../../../data/invitations.ts";
import { routes } from "../../../../routes.ts";
import { Notice } from "../../../../ui/notice.tsx";
import { button } from "../../../../ui/button.ts";
import {
  focusRingStyle,
  linkStyle,
  listItemStyle,
  listStyle,
  sectionHeadingStyle,
  sectionStyle,
  textStyle,
  theme,
} from "../../../../ui/styles.ts";
import { AppShell, type AppShellProps } from "../../shell.tsx";
import { SettingsNav } from "../settings-nav.tsx";
import { InviteDrawer } from "./public/invite-drawer.tsx";
import { MemberActions } from "./public/member-actions.tsx";

type PageProps = Omit<AppShellProps, "current" | "heading"> & {
  notice?: string;
};

export type MembersPageProps = PageProps & {
  members: MemberRow[];
  invitations: PendingInvitation[];
  membersTruncated?: boolean;
  invitationsTruncated?: boolean;
  inviteUrl?: string;
  issues?: readonly Issue[];
  formError?: string;
  values?: { email: string; role: string };
  canInvite: boolean;
  canManage: boolean;
  canAssignOwner: boolean;
};

const visuallyHiddenStyle = css({
  position: "absolute",
  inlineSize: "1px",
  blockSize: "1px",
  padding: 0,
  margin: "-1px",
  overflow: "hidden",
  clipPath: "inset(50%)",
  whiteSpace: "nowrap",
  border: 0,
});

const linkTextStyle = css({
  margin: 0,
  overflowWrap: "anywhere",
  fontSize: theme.font.size.sm,
});

const sectionHeaderStyle = css({
  display: "flex",
  flexWrap: "wrap",
  alignItems: "flex-start",
  justifyContent: "space-between",
  gap: theme.spacing["3"],
});

const sectionIntroStyle = css({
  margin: 0,
  marginBlockStart: theme.spacing["2"],
  color: theme.color["gray-600"],
});

const capNoteStyle = css({
  margin: 0,
  marginBlockStart: theme.spacing["3"],
  color: theme.color["gray-600"],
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
  "--label-2": '"Role"',
  "--label-3": '"Actions"',
  "& th, & td": {
    paddingBlock: theme.spacing["3"],
    paddingInline: theme.spacing["5"],
    textAlign: "start",
    verticalAlign: "middle",
    borderBlockEnd: `${theme.border.width} solid ${theme.color["gray-200"]}`,
  },
  "& thead": {
    position: "sticky",
    insetBlockStart: 0,
    zIndex: 1,
    background: theme.color["gray-100"],
    fontSize: theme.font.size.sm,
    fontWeight: theme.font.weight.semibold,
  },
  "& tbody th": {
    position: "sticky",
    insetInlineStart: 0,
    zIndex: 1,
    background: theme.color.white,
  },
  "& th:first-child": { inlineSize: "60%" },
  "& th:last-child, & td:last-child": {
    inlineSize: "4.5rem",
    textAlign: "end",
    whiteSpace: "nowrap",
  },
  "& tbody tr:last-child th, & tbody tr:last-child td": {
    borderBlockEnd: 0,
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
    "& th:first-child": { inlineSize: "auto" },
    "& th:last-child, & td:last-child": {
      inlineSize: "auto",
      textAlign: "start",
      whiteSpace: "normal",
    },
    "& td:nth-child(2)::before": { content: "var(--label-2) ': '" },
    "& td:nth-child(3)::before": { content: "var(--label-3) ': '" },
    "& th, & td": { whiteSpace: "normal" },
  },
});

const identityStyle = css({
  display: "flex",
  alignItems: "center",
  gap: theme.spacing["3"],
  minInlineSize: 0,
});

const identityTextStyle = css({
  minInlineSize: 0,
});

const avatarStyle = css({
  flex: "none",
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  inlineSize: "2.5rem",
  blockSize: "2.5rem",
  borderRadius: "50%",
  background: `color-mix(in oklab, ${theme.color["blue-600"]} 16%, ${theme.color.white})`,
  color: theme.color["blue-600"],
  fontSize: theme.font.size.xs,
  fontWeight: theme.font.weight.semibold,
});

const nameStyle = css({
  display: "block",
  fontWeight: theme.font.weight.semibold,
  overflow: "hidden",
  textOverflow: "ellipsis",
  whiteSpace: "nowrap",
});

const emailStyle = css({
  display: "block",
  fontSize: theme.font.size.sm,
  color: theme.color["gray-600"],
  overflow: "hidden",
  textOverflow: "ellipsis",
  whiteSpace: "nowrap",
});

const roleBadgeStyle = css({
  display: "inline-block",
  paddingBlock: theme.spacing["0.5"],
  paddingInline: theme.spacing["2"],
  borderRadius: theme.radius.sm,
  background: theme.color["gray-100"],
  fontSize: theme.font.size.xs,
  fontWeight: theme.font.weight.semibold,
});

const emptyStateStyle = css({
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  justifyContent: "center",
  gap: theme.spacing["2"],
  paddingBlock: theme.spacing["8"],
  paddingInline: theme.spacing["5"],
  border: `${theme.border.width} solid ${theme.color["gray-500"]}`,
  borderRadius: theme.radius.md,
  textAlign: "center",
});

function initials(name: string) {
  let parts = name.trim().split(/\s+/).filter(Boolean);
  return parts.length > 0
    ? parts
        .slice(0, 2)
        .map((part) => part[0])
        .join("")
        .toUpperCase()
    : "?";
}

export function MembersPage(handle: Handle<MembersPageProps>) {
  return () => {
    let props = handle.props;
    let emailIssue = props.issues?.find((issue) => issue.path?.[0] === "email");
    let roleIssue = props.issues?.find((issue) => issue.path?.[0] === "role");
    let inviteOpen = Boolean(props.issues?.length || props.formError);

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
          <div mix={sectionHeaderStyle}>
            <div>
              <h2 mix={sectionHeadingStyle}>Members</h2>
              <p mix={sectionIntroStyle}>
                Manage who has access to this organization.
              </p>
            </div>
            {props.canInvite ? (
              <InviteDrawer
                action={routes.app.settings.members.invite.href({
                  organizationId: props.organization.id,
                })}
                csrfToken={props.csrfToken}
                organizationName={props.organization.name}
                emailValue={props.values?.email}
                roleValue={props.values?.role}
                emailError={emailIssue?.message}
                roleError={roleIssue?.message}
                formError={props.formError}
                initiallyOpen={inviteOpen}
              />
            ) : null}
          </div>
          <div
            role="region"
            aria-labelledby="members-table-caption"
            tabIndex={0}
            mix={[tableWrapperStyle, focusRingStyle]}
          >
            <table mix={tableStyle}>
              <caption id="members-table-caption" mix={visuallyHiddenStyle}>
                Members and their organization roles
              </caption>
              <thead>
                <tr>
                  <th scope="col">Member</th>
                  <th scope="col">Role</th>
                  <th scope="col">
                    <span mix={visuallyHiddenStyle}>Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {props.members.map((member) => {
                  let canManageMember =
                    props.canManage && canManageRole(props.role, member.role);

                  return (
                    <tr key={member.id}>
                      <th scope="row">
                        <span mix={identityStyle}>
                          <span mix={avatarStyle} aria-hidden="true">
                            {initials(member.name)}
                          </span>
                          <span mix={identityTextStyle}>
                            <strong mix={nameStyle} title={member.name}>
                              {member.name}
                            </strong>
                            <span mix={emailStyle} title={member.email}>
                              {member.email}
                            </span>
                          </span>
                        </span>
                      </th>
                      <td>
                        <span mix={roleBadgeStyle}>
                          {roleLabel(member.role)}
                        </span>
                      </td>
                      <td>
                        {canManageMember ? (
                          <MemberActions
                            memberId={member.id}
                            memberName={member.name}
                            role={member.role}
                            roleLabel={roleLabel(member.role)}
                            csrfToken={props.csrfToken}
                            roleAction={routes.app.settings.members.memberRole.href(
                              {
                                organizationId: props.organization.id,
                                userId: member.id,
                              },
                            )}
                            removeAction={routes.app.settings.members.memberRemove.href(
                              {
                                organizationId: props.organization.id,
                                userId: member.id,
                              },
                            )}
                            canAssignOwner={props.canAssignOwner}
                          />
                        ) : (
                          <>
                            <span mix={visuallyHiddenStyle}>
                              No actions available for {member.name}
                            </span>
                            <span aria-hidden="true">—</span>
                          </>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {props.membersTruncated ? (
            <p mix={capNoteStyle}>
              Only the first {props.members.length} members (oldest first) are
              shown.
            </p>
          ) : null}
        </section>

        <section mix={sectionStyle}>
          <h2 mix={sectionHeadingStyle}>Pending invitations</h2>
          {props.invitationsTruncated ? (
            <p mix={capNoteStyle}>
              Only the {props.invitations.length} most recent pending
              invitations are shown.
            </p>
          ) : null}
          {props.invitations.length > 0 ? (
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
                        mix={button({ variant: "secondary", size: "sm" })}
                      >
                        Cancel invitation
                      </button>
                    </form>
                  ) : null}
                </li>
              ))}
            </ul>
          ) : (
            <div mix={emptyStateStyle}>
              <strong>No pending invitations</strong>
              <p mix={textStyle}>Invitations you send will appear here.</p>
            </div>
          )}
        </section>
      </AppShell>
    );
  };
}
