import type { Handle } from "remix/component";
import { css } from "remix/component";

import type { MemberRow } from "../../../../data/memberships.ts";
import { canManageRole, roleLabel } from "../../../../data/rbac.ts";
import { routes } from "../../../../routes.ts";
import { Avatar } from "../../../../ui/avatar.tsx";
import {
  identityStyle,
  identityTextStyle,
  theme,
  visuallyHiddenStyle,
} from "../../../../ui/styles.ts";
import { Table, type TableColumn } from "../../../../ui/table.tsx";
import { MemberActions } from "./public/member-actions.tsx";

export interface MembersTableProps {
  members: MemberRow[];
  /** Id of the signed-in user, so their own row can carry the "You" badge. */
  currentUserId: string;
  /** Signed-in user's organization role, for manage checks. */
  role: string;
  canManage: boolean;
  canAssignOwner: boolean;
  csrfToken: string;
  organizationId: string;
  membersTruncated?: boolean;
}

// Members-only layers for the shared <Table> scaffold (ui/table.tsx): the
// scaffold owns the scroll region, hairlines, sticky headers, column
// widths (<col>), alignment, stacked labels, and stacked layout. This
// component owns the wrapper margin, the actions column's nowrap (the
// shared stacked rules reset nowrap/alignment when columns stack, so no
// reset is needed here), and the cell content recipes below.
const membersTableWrapperStyle = css({
  marginBlockStart: theme.spacing["3"],
});

const membersActionsColumnStyle = css({
  whiteSpace: "nowrap",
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

const capNoteStyle = css({
  margin: 0,
  marginBlockStart: theme.spacing["3"],
  color: theme.color["gray-600"],
  fontSize: theme.font.size.sm,
});

/**
 * The members data table: column definitions plus the shared <Table>
 * scaffold, including the truncation note shown under the table. The page
 * owns the section heading/intro and invite affordance around it.
 */
export function MembersTable(handle: Handle<MembersTableProps>) {
  return () => {
    let props = handle.props;

    let columns: TableColumn<MemberRow>[] = [
      {
        id: "member",
        header: "Member",
        rowHeader: true,
        width: "62%",
        cell: (member) => (
          <span mix={identityStyle}>
            <Avatar name={member.name} size="sm" />
            <span mix={identityTextStyle}>
              <span mix={nameLineStyle}>
                <strong mix={nameStyle} title={member.name}>
                  {member.name}
                </strong>
                {member.id === props.currentUserId ? (
                  <span mix={youBadgeStyle}>You</span>
                ) : null}
              </span>
              <span mix={emailStyle} title={member.email}>
                {member.email}
              </span>
            </span>
          </span>
        ),
      },
      {
        id: "role",
        header: "Role",
        width: "28%",
        cell: (member) => (
          <span mix={roleBadgeStyle}>{roleLabel(member.role)}</span>
        ),
      },
      {
        id: "actions",
        header: <span mix={visuallyHiddenStyle}>Actions</span>,
        label: "Actions",
        width: "10%",
        align: "end",
        mix: membersActionsColumnStyle,
        cell: (member) => {
          let canManageMember =
            props.canManage && canManageRole(props.role, member.role);

          return canManageMember ? (
            <MemberActions
              memberId={member.id}
              memberName={member.name}
              role={member.role}
              roleLabel={roleLabel(member.role)}
              csrfToken={props.csrfToken}
              roleAction={routes.app.settings.members.memberRole.href({
                organizationId: props.organizationId,
                userId: member.id,
              })}
              removeAction={routes.app.settings.members.memberRemove.href({
                organizationId: props.organizationId,
                userId: member.id,
              })}
              canAssignOwner={props.canAssignOwner}
            />
          ) : (
            <>
              <span mix={visuallyHiddenStyle}>
                No actions available for {member.name}
              </span>
              <span aria-hidden="true">—</span>
            </>
          );
        },
      },
    ];

    return (
      <>
        <Table
          caption="Members and their organization roles"
          columns={columns}
          rows={props.members}
          rowId={(member) => member.id}
          wrapperMix={membersTableWrapperStyle}
        />
        {props.membersTruncated ? (
          <p mix={capNoteStyle}>
            Only the first {props.members.length} members (oldest first) are
            shown.
          </p>
        ) : null}
      </>
    );
  };
}
