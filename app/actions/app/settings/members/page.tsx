import type { Handle } from "remix/component";
import { css } from "remix/component";
import type { Issue } from "remix/data-schema";

import type { MemberRow } from "../../../../data/memberships.ts";
import { roleLabel } from "../../../../data/rbac.ts";
import type { PendingInvitation } from "../../../../data/invitations.ts";
import { routes } from "../../../../routes.ts";
import { formatDate } from "../../../../utils/format-date.ts";
import { Notice } from "../../../../ui/notice.tsx";
import { PageHeader } from "../../../../ui/page-header.tsx";
import { button } from "../../../../ui/button.ts";
import {
  focusRingStyle,
  linkStyle,
  sectionHeadingStyle,
  sectionStyle,
  textStyle,
  theme,
} from "../../../../ui/styles.ts";
import { AppShell, type AppShellProps } from "../../shell.tsx";
import { SettingsNav } from "../settings-nav.tsx";
import { MembersTable } from "./members-table.tsx";
import { InviteDrawer } from "./public/invite-drawer.tsx";

type PageProps = Omit<AppShellProps, "current"> & {
  notice?: string;
};

export type MembersPageProps = PageProps & {
  /** Id of the signed-in user, so their own row can carry the "You" badge. */
  currentUserId: string;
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
          <MembersTable
            members={props.members}
            currentUserId={props.currentUserId}
            role={props.role}
            canManage={props.canManage}
            canAssignOwner={props.canAssignOwner}
            csrfToken={props.csrfToken}
            organizationId={props.organization.id}
            membersTruncated={props.membersTruncated}
          />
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
                      {/* Same quiet text treatment as the drawer Cancel:
                          plain text at rest, subtle background on hover. */}
                      <button
                        type="submit"
                        mix={button({ variant: "quiet", size: "sm" })}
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
