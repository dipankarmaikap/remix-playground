import { completeAuth } from "remix/auth";
import type { RemixNode } from "remix/component";
import type { Database } from "remix/data-table";
import * as s from "remix/data-schema";
import type { Issue } from "remix/data-schema";
import { getCsrfToken } from "remix/middleware/csrf";
import { redirect } from "remix/response/redirect";
import { createController } from "remix/router";
import { Session } from "remix/session";

import type { AuthIdentity } from "../../data/identity.ts";
import {
  cancelInvitation,
  cancelPendingInvitationsForEmail,
  createInvitation,
  listPendingInvitations,
} from "../../data/invitations.ts";
import {
  countOwners,
  findMembership,
  listMembers,
  removeMember,
  updateMemberRole,
} from "../../data/memberships.ts";
import { resolveIdentity } from "../../data/identity.ts";
import {
  createOrganizationWithOwner,
  deleteOrganization,
  updateOrganizationName,
} from "../../data/organizations.ts";
import {
  canManageRole,
  hasPermission,
  isInvitableRole,
  isRole,
} from "../../data/rbac.ts";
import {
  requireAccount,
  requireActiveOrganization,
  requirePermission,
} from "../../middleware/authorization.ts";
import { findUserById } from "../../data/users.ts";

import { appConfig } from "../../config.ts";
import { routes } from "../../routes.ts";
import { readText } from "../../utils/form-data/read-text.ts";
import { NO_STORE } from "../../utils/response-headers.ts";
import { shellProps } from "../app-shell.tsx";
import {
  MembersPage,
  NewOrganizationPage,
  OrganizationSettingsPage,
  OrganizationsPage,
} from "./page.tsx";
import { invitationForm, memberRoleForm, organizationForm } from "./schema.ts";

interface RenderContext {
  db: Database;
  session: Session;
  render: (node: RemixNode, init?: ResponseInit) => Response;
}

function readNotice(session: Session): string | undefined {
  let value = session.get("notice");
  return typeof value === "string" ? value : undefined;
}

function failWithNotice(
  session: Session,
  organizationId: string,
  message: string,
) {
  session.flash("notice", message);
  return redirect(routes.organizations.members.href({ organizationId }), {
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
    status?: number;
  } = {},
) {
  let { organization } = identity;
  let [members, invitations] = await Promise.all([
    listMembers(context.db, organization.id),
    listPendingInvitations(context.db, organization.id),
  ]);

  return context.render(
    <MembersPage
      {...shellProps(identity, csrfToken)}
      members={members}
      invitations={invitations}
      notice={readNotice(context.session)}
      inviteUrl={options.inviteUrl}
      issues={options.issues}
      formError={options.formError}
      canInvite={hasPermission(identity.role, "members:invite")}
      canManage={hasPermission(identity.role, "members:update")}
      canAssignOwner={identity.role === "owner"}
    />,
    { status: options.status, headers: NO_STORE },
  );
}

export default createController(routes.organizations, {
  middleware: [requireAccount("Sign in to manage organizations.")],
  actions: {
    async index(context) {
      let identity = context.auth.identity;
      return context.render(
        <OrganizationsPage
          {...shellProps(identity, getCsrfToken(context))}
          notice={readNotice(context.session)}
        />,
        { headers: NO_STORE },
      );
    },

    newIndex(context) {
      let identity = context.auth.identity;
      return context.render(
        <NewOrganizationPage
          {...shellProps(identity, getCsrfToken(context))}
        />,
        { headers: NO_STORE },
      );
    },

    async newAction(context) {
      let identity = context.auth.identity;
      let parsed = s.parseSafe(organizationForm, context.formData);

      if (!parsed.success) {
        return context.render(
          <NewOrganizationPage
            {...shellProps(identity, getCsrfToken(context))}
            values={{ name: readText(context.formData, "name") }}
            issues={parsed.issues}
          />,
          { status: 400, headers: NO_STORE },
        );
      }

      let organization = await createOrganizationWithOwner(context.db, {
        name: parsed.value.name,
        ownerId: identity.id,
      });
      let session = completeAuth(context);
      session.set("auth", {
        userId: identity.id,
        organizationId: organization.id,
      });
      session.flash("notice", `Created ${organization.name}.`);
      return redirect(routes.organizations.index.href(), {
        status: 303,
        headers: NO_STORE,
      });
    },

    async switch(context) {
      let identity = context.auth.identity;
      let organizationId = readText(context.formData, "organizationId");
      let membership = await findMembership(
        context.db,
        identity.id,
        organizationId,
      );

      if (!membership) {
        context.session.flash(
          "notice",
          "You are not a member of that organization.",
        );
        return redirect(routes.organizations.index.href(), {
          status: 303,
          headers: NO_STORE,
        });
      }

      let organization = identity.organizations.find(
        (item) => item.id === organizationId,
      );
      let session = completeAuth(context);
      session.set("auth", { userId: identity.id, organizationId });
      session.flash(
        "notice",
        `Switched to ${organization?.name ?? "organization"}.`,
      );
      return redirect(routes.dashboard.href(), {
        status: 303,
        headers: NO_STORE,
      });
    },

    members: {
      middleware: [
        requirePermission("members:read", "You can't view members."),
        requireActiveOrganization("That organization isn't active."),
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
        requireActiveOrganization("That organization isn't active."),
      ],
      async handler(context) {
        let identity = context.auth.identity;
        let parsed = s.parseSafe(invitationForm, context.formData);

        if (!parsed.success) {
          return renderMembers(context, identity, getCsrfToken(context), {
            issues: parsed.issues,
            status: 400,
          });
        }

        let role = parsed.value.role;
        if (!isInvitableRole(role)) {
          return renderMembers(context, identity, getCsrfToken(context), {
            formError: "Choose Admin or Member.",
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
        return redirect(
          routes.organizations.members.href({
            organizationId: identity.organization.id,
          }),
          { status: 303, headers: NO_STORE },
        );
      },
    },

    memberRole: {
      middleware: [
        requirePermission("members:update", "You can't change roles."),
        requireActiveOrganization("That organization isn't active."),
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
            identity.organization.id,
            "That member or role isn't valid.",
          );
        }
        if (!canManageRole(identity.role, target.role)) {
          return failWithNotice(
            context.session,
            identity.organization.id,
            "You can't change this member's role.",
          );
        }
        // Only owners may create new owners; allowing an admin to assign the
        // owner role would let them escalate privileges in one POST.
        if (parsed.value.role === "owner" && identity.role !== "owner") {
          return failWithNotice(
            context.session,
            identity.organization.id,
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
            identity.organization.id,
            "An organization needs at least one owner.",
          );
        }

        let updated = await updateMemberRole(context.db, {
          userId,
          organizationId,
          role: parsed.value.role,
        });
        if (!updated) {
          return failWithNotice(
            context.session,
            identity.organization.id,
            "An organization needs at least one owner.",
          );
        }
        context.session.flash("notice", "Member role updated.");
        return redirect(routes.organizations.members.href({ organizationId }), {
          status: 303,
          headers: NO_STORE,
        });
      },
    },

    memberRemove: {
      middleware: [
        requirePermission("members:remove", "You can't remove members."),
        requireActiveOrganization("That organization isn't active."),
      ],
      async handler(context) {
        let identity = context.auth.identity;
        let organizationId = identity.organization.id;
        let userId = context.params.userId;
        let target = await findMembership(context.db, userId, organizationId);

        if (!target) {
          return failWithNotice(
            context.session,
            identity.organization.id,
            "That member isn't in this organization.",
          );
        }
        if (!canManageRole(identity.role, target.role)) {
          return failWithNotice(
            context.session,
            identity.organization.id,
            "You can't remove this member.",
          );
        }
        if (
          target.role === "owner" &&
          (await countOwners(context.db, organizationId)) <= 1
        ) {
          return failWithNotice(
            context.session,
            identity.organization.id,
            "An organization needs at least one owner.",
          );
        }

        let removed = await removeMember(context.db, {
          userId,
          organizationId,
        });
        if (!removed) {
          return failWithNotice(
            context.session,
            identity.organization.id,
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
        return redirect(routes.organizations.members.href({ organizationId }), {
          status: 303,
          headers: NO_STORE,
        });
      },
    },

    settingsIndex: {
      middleware: [
        requirePermission(
          "organization:update",
          "You can't edit organization settings.",
        ),
        requireActiveOrganization("That organization isn't active."),
      ],
      async handler(context) {
        let identity = context.auth.identity;
        return context.render(
          <OrganizationSettingsPage
            {...shellProps(identity, getCsrfToken(context))}
            notice={readNotice(context.session)}
            canDelete={hasPermission(identity.role, "organization:delete")}
          />,
          { headers: NO_STORE },
        );
      },
    },

    settingsAction: {
      middleware: [
        requirePermission(
          "organization:update",
          "You can't edit organization settings.",
        ),
        requireActiveOrganization("That organization isn't active."),
      ],
      async handler(context) {
        let identity = context.auth.identity;
        let organizationId = identity.organization.id;
        let parsed = s.parseSafe(organizationForm, context.formData);

        if (!parsed.success) {
          return context.render(
            <OrganizationSettingsPage
              {...shellProps(identity, getCsrfToken(context))}
              values={{ name: readText(context.formData, "name") }}
              issues={parsed.issues}
              notice={readNotice(context.session)}
              canDelete={hasPermission(identity.role, "organization:delete")}
            />,
            { status: 400, headers: NO_STORE },
          );
        }

        await updateOrganizationName(
          context.db,
          organizationId,
          parsed.value.name,
        );
        context.session.flash("notice", "Organization settings saved.");
        return redirect(routes.organizations.index.href(), {
          status: 303,
          headers: NO_STORE,
        });
      },
    },

    delete: {
      middleware: [
        requirePermission(
          "organization:delete",
          "Only owners can delete organizations.",
        ),
        requireActiveOrganization("That organization isn't active."),
      ],
      async handler(context) {
        let identity = context.auth.identity;
        if (readText(context.formData, "confirm") !== "yes") {
          context.session.flash("notice", "Confirm the deletion first.");
          return redirect(routes.organizations.index.href(), {
            status: 303,
            headers: NO_STORE,
          });
        }

        await deleteOrganization(context.db, identity.organization.id);
        let nextIdentity = await resolveIdentity(context.db, identity.id);
        let session = completeAuth(context);
        if (nextIdentity) {
          session.set("auth", {
            userId: identity.id,
            organizationId: nextIdentity.organization.id,
          });
        } else {
          session.unset("auth");
        }
        session.flash("notice", "Organization deleted.");
        return redirect(routes.organizations.index.href(), {
          status: 303,
          headers: NO_STORE,
        });
      },
    },

    invitationCancel: {
      middleware: [
        requirePermission("members:invite", "You can't manage invitations."),
        requireActiveOrganization("That organization isn't active."),
      ],
      async handler(context) {
        let identity = context.auth.identity;
        let organizationId = identity.organization.id;
        await cancelInvitation(context.db, {
          organizationId,
          invitationId: context.params.invitationId,
        });
        context.session.flash("notice", "Invitation cancelled.");
        return redirect(routes.organizations.members.href({ organizationId }), {
          status: 303,
          headers: NO_STORE,
        });
      },
    },
  },
});
