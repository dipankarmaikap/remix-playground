import type { Handle } from "remix/component";
import { css } from "remix/component";
import type { Issue } from "remix/data-schema";

import type { MemberRow } from "../../../../data/memberships.ts";
import { canManageRole, roleLabel } from "../../../../data/rbac.ts";
import type { PendingInvitation } from "../../../../data/invitations.ts";
import { routes } from "../../../../routes.ts";
import { formatDate } from "../../../../utils/format-date.ts";
import { Notice } from "../../../../ui/notice.tsx";
import { PageHeader } from "../../../../ui/page-header.tsx";
import { Avatar } from "../../../../ui/avatar.tsx";
import { Table } from "../../../../ui/table.tsx";
import {
  focusRingStyle,
  identityStyle,
  identityTextStyle,
  linkStyle,
  sectionHeadingStyle,
  sectionStyle,
  textStyle,
  theme,
} from "../../../../ui/styles.ts";
import { AppShell, type AppShellProps } from "../../shell.tsx";
import { SettingsNav } from "../settings-nav.tsx";
import { InviteDrawer } from "./public/invite-drawer.tsx";
import { MemberActions } from "./public/member-actions.tsx";

type PageProps = Omit<AppShellProps, "current"> & {
  notice?: string;
};

export type MembersPageProps = PageProps & {
  /** Id of the signed-in user, so their own row can carry the "You" badge. */
  currentUserId?: string;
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

// Members-only layers for the shared <Table> scaffold (ui/table.tsx),
// passed as wrapperMix/tableMix below: the scaffold owns the scroll
// region, hairlines, sticky headers, and stacked layout; these layers own
// the wrapper's top margin, the column widths, and actions alignment, and
// reset those widths when the columns stack.
const membersTableWrapperStyle = css({
  marginBlockStart: theme.spacing["3"],
});

const membersColumnsStyle = css({
  "& th:first-child": { inlineSize: "62%" },
  "& th:nth-child(2)": { inlineSize: "28%" },
  "& th:last-child, & td:last-child": {
    inlineSize: "10%",
    textAlign: "end",
    whiteSpace: "nowrap",
  },
  "@container (width < 600px)": {
    "& th:first-child, & th:nth-child(2), & th:last-child, & td:last-child": {
      inlineSize: "auto",
    },
    "& th:last-child, & td:last-child": {
      textAlign: "start",
      whiteSpace: "normal",
    },
  },
});

const nameLineStyle = css({
  display: "flex",
  alignItems: "center",
  gap: theme.spacing["2"],
  minInlineSize: 0,
});

const nameStyle = css({
  fontWeight: theme.font.weight.semibold,
  minInlineSize: 0,
  overflow: "hidden",
  textOverflow: "ellipsis",
  whiteSpace: "nowrap",
});

const youBadgeStyle = css({
  display: "inline-flex",
  flex: "none",
  alignItems: "center",
  paddingBlock: "1px",
  paddingInline: theme.spacing["1.5"],
  borderRadius: theme.radius.sm,
  background: `color-mix(in oklab, ${theme.color["blue-600"]} 12%, ${theme.color.white})`,
  color: theme.color["blue-600"],
  fontSize: theme.font.size.xs,
  fontWeight: theme.font.weight.semibold,
});

const emailStyle = css({
  display: "block",
  fontSize: theme.font.size.sm,
  color: theme.color["gray-600"],
  overflowWrap: "anywhere",
});

const roleBadgeStyle = css({
  display: "inline-block",
  paddingBlock: theme.spacing["0.5"],
  paddingInline: theme.spacing["2"],
  borderRadius: theme.radius.sm,
  background: theme.color.white,
  border: `${theme.border.width} solid ${theme.color["gray-200"]}`,
  color: theme.color["gray-900"],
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
  textAlign: "center",
});

// Pending invitations are a hairline-divided list, like the table rows
// above, not boxed cards.
const invitationListStyle = css({
  margin: 0,
  padding: 0,
  listStyle: "none",
});

const invitationItemStyle = css({
  display: "flex",
  flexWrap: "wrap",
  alignItems: "center",
  justifyContent: "space-between",
  // 16px row gap; the spacing scale has no 4 step.
  gap: "1rem",
  paddingBlock: theme.spacing["3"],
  borderBlockEnd: `${theme.border.width} solid ${theme.color["gray-200"]}`,
  "&:last-child": { borderBlockEnd: 0 },
});

const invitationTextStyle = css({
  display: "flex",
  flexDirection: "column",
  gap: theme.spacing["0.5"],
  minInlineSize: 0,
});

const invitationEmailStyle = css({
  fontWeight: theme.font.weight.semibold,
  overflowWrap: "anywhere",
});

const invitationMetaStyle = css({
  color: theme.color["gray-600"],
  fontSize: theme.font.size.sm,
});

// Quiet underlined cancel, red on hover. The padding/min size keep a
// comfortable pointer target even though no box is drawn around the label.
const cancelInvitationStyle = css({
  flex: "none",
  minBlockSize: theme.control["12"],
  paddingBlock: theme.spacing["2"],
  paddingInline: theme.spacing["2"],
  font: "inherit",
  fontSize: theme.font.size.sm,
  color: theme.color["gray-600"],
  background: "transparent",
  border: 0,
  borderRadius: theme.radius.sm,
  textDecoration: "underline",
  textUnderlineOffset: theme.font.underlineOffset,
  whiteSpace: "nowrap",
  cursor: "pointer",
  "&:hover": {
    color: theme.color["red-600"],
  },
});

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
      >
        <PageHeader
          heading="Settings"
          intro={`People in ${props.organization.name}.`}
        />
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
          <Table
            caption="Members and their organization roles"
            wrapperMix={membersTableWrapperStyle}
            tableMix={membersColumnsStyle}
          >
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
                        <Avatar name={member.name} size="sm" />
                        <span mix={identityTextStyle}>
                          <span mix={nameLineStyle}>
                            <strong mix={nameStyle} title={member.name}>
                              {member.name}
                            </strong>
                            {props.currentUserId != null &&
                            member.id === props.currentUserId ? (
                              <span mix={youBadgeStyle}>You</span>
                            ) : null}
                          </span>
                          <span mix={emailStyle} title={member.email}>
                            {member.email}
                          </span>
                        </span>
                      </span>
                    </th>
                    <td data-label="Role">
                      <span mix={roleBadgeStyle}>{roleLabel(member.role)}</span>
                    </td>
                    <td data-label="Actions">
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
          </Table>
          {props.membersTruncated ? (
            <p mix={capNoteStyle}>
              Only the first {props.members.length} members (oldest first) are
              shown.
            </p>
          ) : null}
        </section>

        <section mix={sectionStyle}>
          <h2 mix={sectionHeadingStyle}>Pending invitations</h2>
          <p mix={textStyle}>
            Invitations you've sent that haven't been accepted yet.
          </p>
          {props.invitationsTruncated ? (
            <p mix={capNoteStyle}>
              Only the {props.invitations.length} most recent pending
              invitations are shown.
            </p>
          ) : null}
          {props.invitations.length > 0 ? (
            <ul mix={invitationListStyle}>
              {props.invitations.map((invitation) => (
                <li key={invitation.id} mix={invitationItemStyle}>
                  <span mix={invitationTextStyle}>
                    <span mix={invitationEmailStyle}>{invitation.email}</span>
                    <span mix={invitationMetaStyle}>
                      {roleLabel(invitation.role)} · Expires{" "}
                      {formatDate(invitation.expires_at)}
                    </span>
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
                        mix={[cancelInvitationStyle, focusRingStyle]}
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
