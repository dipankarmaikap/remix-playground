import type { RemixNode } from "remix/component";
import type { Database } from "remix/data-table";
import * as s from "remix/data-schema";
import type { Issue } from "remix/data-schema";
import { getCsrfToken } from "remix/middleware/csrf";
import { redirect } from "remix/response/redirect";
import { createController } from "remix/router";
import type { Session } from "remix/session";

import { appConfig } from "../../../../config.ts";
import type { AuthIdentity } from "../../../../data/identity.ts";
import {
  cancelInvitation,
  cancelPendingInvitationsForEmail,
  createInvitation,
  DEFAULT_PENDING_INVITATIONS_LIMIT,
  listPendingInvitations,
} from "../../../../data/invitations.ts";
import {
  countOwners,
  DEFAULT_MEMBERS_LIMIT,
  findMembership,
  listMembers,
  removeMember,
  updateMemberRole,
} from "../../../../data/memberships.ts";
import {
  canManageRole,
  hasPermission,
  isInvitableRole,
  isRole,
} from "../../../../data/rbac.ts";
import { findUserById } from "../../../../data/users.ts";
import {
  requireAccount,
  requireOrganization,
  requirePermission,
} from "../../../../middleware/authorization.ts";
import { routes } from "../../../../routes.ts";
import { readText } from "../../../../utils/form-data/read-text.ts";
import { NO_STORE } from "../../../../utils/response-headers.ts";
import { readNotice } from "../../../read-notice.ts";
import { shellProps } from "../../shell.tsx";
import { MembersPage } from "./page.tsx";
import { invitationForm, memberRoleForm } from "./schema.ts";

interface RenderContext {
  db: Database;
  session: Session;
  render: (node: RemixNode, init?: ResponseInit) => Response;
}

function membersHref(organizationId: string) {
  return routes.app.settings.members.index.href({ organizationId });
}

function failWithNotice(
  session: Session,
  organizationId: string,
  message: string,
) {
  session.flash("notice", message);
  return redirect(membersHref(organizationId), {
    status: 303,
    headers: NO_STORE,
  });
}

async function renderMembers<C extends RenderContext>(
  context: C,
  identity: AuthIdentity,
  csrfToken: string,
  options: {
    inviteUrl?: string;
    issues?: readonly Issue[];
    formError?: string;
    values?: { email: string; role: string };
    status?: number;
  } = {},
) {
  let { organization } = identity;
  let memberLimit = DEFAULT_MEMBERS_LIMIT;
  let invitationLimit = DEFAULT_PENDING_INVITATIONS_LIMIT;
  let [memberRows, invitationRows] = await Promise.all([
    listMembers(context.db, organization.id, { limit: memberLimit + 1 }),
    listPendingInvitations(context.db, organization.id, {
      limit: invitationLimit + 1,
    }),
  ]);
  let membersTruncated = memberRows.length > memberLimit;
  let invitationsTruncated = invitationRows.length > invitationLimit;
  let members = membersTruncated
    ? memberRows.slice(0, memberLimit)
    : memberRows;
  let invitations = invitationsTruncated
    ? invitationRows.slice(0, invitationLimit)
    : invitationRows;

  return context.render(
    <MembersPage
      {...shellProps(identity, csrfToken)}
      currentUserId={identity.id}
      members={members}
      invitations={invitations}
      membersTruncated={membersTruncated}
      invitationsTruncated={invitationsTruncated}
      notice={readNotice(context.session)}
      inviteUrl={options.inviteUrl}
      issues={options.issues}
      formError={options.formError}
      values={options.values}
      canInvite={hasPermission(identity.role, "members:invite")}
      canManage={hasPermission(identity.role, "members:update")}
      canAssignOwner={identity.role === "owner"}
    />,
    { status: options.status, headers: NO_STORE },
  );
}

export default createController(routes.app.settings.members, {
  middleware: [
    requireAccount("Sign in to view your settings."),
    requireOrganization("That organization isn't active."),
  ],
  actions: {
    index: {
      middleware: [
        requirePermission("members:read", "You can't view members."),
      ],
      async handler(context) {
        let inviteUrl = context.session.get("inviteUrl");
        if (typeof inviteUrl === "string") {
          context.session.unset("inviteUrl");
        }
        return renderMembers(
          context,
          context.auth.identity,
          getCsrfToken(context),
          {
            inviteUrl: typeof inviteUrl === "string" ? inviteUrl : undefined,
          },
        );
      },
    },

    invite: {
      middleware: [
        requirePermission("members:invite", "You can't invite members."),
      ],
      async handler(context) {
        let identity = context.auth.identity;
        let parsed = s.parseSafe(invitationForm, context.formData);
        // Keep what the owner typed so a single field error does not silently
        // reset the chosen role back to the default.
        let values = {
          email: readText(context.formData, "email"),
          role: readText(context.formData, "role"),
        };

        if (!parsed.success) {
          return renderMembers(context, identity, getCsrfToken(context), {
            issues: parsed.issues,
            values,
            status: 400,
          });
        }

        let role = parsed.value.role;
        if (!isInvitableRole(role)) {
          return renderMembers(context, identity, getCsrfToken(context), {
            formError: "Choose Admin or Member.",
            values,
            status: 400,
          });
        }

        let { token } = await createInvitation(context.db, {
          organizationId: identity.organization.id,
          email: parsed.value.email,
          role,
          invitedBy: identity.id,
        });
        let inviteUrl = new URL(
          routes.invitations.show.href({ token }),
          appConfig.publicOrigin ?? context.url.origin,
        ).href;
        context.session.set("inviteUrl", inviteUrl);
        context.session.flash("notice", "Invitation created.");
        return redirect(membersHref(identity.organization.id), {
          status: 303,
          headers: NO_STORE,
        });
      },
    },

    memberRole: {
      middleware: [
        requirePermission("members:update", "You can't change roles."),
      ],
      async handler(context) {
        let identity = context.auth.identity;
        let organizationId = identity.organization.id;
        let userId = context.params.userId;
        let parsed = s.parseSafe(memberRoleForm, context.formData);
        let target = await findMembership(context.db, userId, organizationId);

        if (!parsed.success || !isRole(parsed.value.role) || !target) {
          return failWithNotice(
            context.session,
            organizationId,
            "That member or role isn't valid.",
          );
        }
        if (!canManageRole(identity.role, target.role)) {
          return failWithNotice(
            context.session,
            organizationId,
            "You can't change this member's role.",
          );
        }
        if (parsed.value.role === "owner" && identity.role !== "owner") {
          return failWithNotice(
            context.session,
            organizationId,
            "Only owners can assign the owner role.",
          );
        }
        if (
          target.role === "owner" &&
          parsed.value.role !== "owner" &&
          (await countOwners(context.db, organizationId)) <= 1
        ) {
          return failWithNotice(
            context.session,
            organizationId,
            "An organization needs at least one owner.",
          );
        }

        let updated = await updateMemberRole(context.db, {
          userId,
          organizationId,
          role: parsed.value.role,
          actorRole: identity.role,
        });
        if (!updated) {
          return failWithNotice(
            context.session,
            organizationId,
            "An organization needs at least one owner.",
          );
        }
        context.session.flash("notice", "Member role updated.");
        return redirect(membersHref(organizationId), {
          status: 303,
          headers: NO_STORE,
        });
      },
    },

    memberRemove: {
      middleware: [
        requirePermission("members:remove", "You can't remove members."),
      ],
      async handler(context) {
        let identity = context.auth.identity;
        let organizationId = identity.organization.id;
        let userId = context.params.userId;
        let target = await findMembership(context.db, userId, organizationId);

        if (!target) {
          return failWithNotice(
            context.session,
            organizationId,
            "That member isn't in this organization.",
          );
        }
        if (!canManageRole(identity.role, target.role)) {
          return failWithNotice(
            context.session,
            organizationId,
            "You can't remove this member.",
          );
        }
        if (
          target.role === "owner" &&
          (await countOwners(context.db, organizationId)) <= 1
        ) {
          return failWithNotice(
            context.session,
            organizationId,
            "An organization needs at least one owner.",
          );
        }

        let removed = await removeMember(context.db, {
          userId,
          organizationId,
          actorRole: identity.role,
        });
        if (!removed) {
          return failWithNotice(
            context.session,
            organizationId,
            "An organization needs at least one owner.",
          );
        }
        let targetUser = await findUserById(context.db, userId);
        if (targetUser) {
          await cancelPendingInvitationsForEmail(context.db, {
            organizationId,
            email: targetUser.email,
          });
        }
        context.session.flash("notice", "Member removed.");
        return redirect(membersHref(organizationId), {
          status: 303,
          headers: NO_STORE,
        });
      },
    },

    invitationCancel: {
      middleware: [
        requirePermission("members:invite", "You can't manage invitations."),
      ],
      async handler(context) {
        let identity = context.auth.identity;
        let organizationId = identity.organization.id;
        let cancelled = await cancelInvitation(context.db, {
          organizationId,
          invitationId: context.params.invitationId,
        });
        context.session.flash(
          "notice",
          cancelled
            ? "Invitation cancelled."
            : "That invitation is no longer pending.",
        );
        return redirect(membersHref(organizationId), {
          status: 303,
          headers: NO_STORE,
        });
      },
    },
  },
});
