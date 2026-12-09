import { form, get, post, resources, route } from "remix/routes";

export const routes = route({
  assets: get("/assets/*path"),
  home: "/",
  login: form("/login"),
  register: form("/register"),
  logout: post("/logout"),
  health: get("/health"),
  app: {
    index: get("/app"),
    dashboard: {
      index: get("/app/:organizationId/dashboard"),
    },
    clients: resources("/app/:organizationId/clients", {
      only: ["index", "new", "create", "edit", "update", "destroy"],
      param: "clientId",
    }),
    organizations: {
      new: form("/app/organizations/new"),
      switch: post("/app/organizations/switch"),
    },
    settings: {
      profile: form("/app/:organizationId/settings/profile"),
      organization: {
        profile: {
          index: get("/app/:organizationId/settings/organization/profile"),
          action: post("/app/:organizationId/settings/organization/profile"),
          destroy: post(
            "/app/:organizationId/settings/organization/profile/delete",
          ),
        },
        preferences: {
          index: get("/app/:organizationId/settings/organization/preferences"),
        },
      },
      members: {
        index: get("/app/:organizationId/settings/members"),
        invite: post("/app/:organizationId/settings/members/invite"),
        memberRole: post("/app/:organizationId/settings/members/:userId/role"),
        memberRemove: post(
          "/app/:organizationId/settings/members/:userId/remove",
        ),
        invitationCancel: post(
          "/app/:organizationId/settings/members/invitations/:invitationId/cancel",
        ),
      },
      security: {
        sessions: {
          index: get("/app/:organizationId/settings/security/sessions"),
          revokeSession: post(
            "/app/:organizationId/settings/security/sessions/:sessionId/revoke",
          ),
          revokeOtherSessions: post(
            "/app/:organizationId/settings/security/sessions/revoke-others",
          ),
          revokeAllSessions: post(
            "/app/:organizationId/settings/security/sessions/revoke-all",
          ),
        },
        password: {
          index: get("/app/:organizationId/settings/security/password"),
        },
      },
    },
  },
  invitations: {
    show: get("/invitations/:token"),
    accept: post("/invitations/:token/accept"),
  },
});
