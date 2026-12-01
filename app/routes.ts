import { form, get, post, route } from "remix/routes";

export const routes = route({
  assets: get("/assets/*path"),
  home: "/",
  login: form("/login"),
  register: form("/register"),
  logout: post("/logout"),
  health: get("/health"),
  app: {
    index: get("/app"),
    dashboard: get("/app/:organizationId/dashboard"),
    settings: {
      profile: get("/app/:organizationId/settings/profile"),
      profileAction: post("/app/:organizationId/settings/profile"),
      organization: get("/app/:organizationId/settings/organization"),
      organizationAction: post("/app/:organizationId/settings/organization"),
      organizationDelete: post(
        "/app/:organizationId/settings/organization/delete",
      ),
      members: get("/app/:organizationId/settings/members"),
      invite: post("/app/:organizationId/settings/members/invite"),
      memberRole: post("/app/:organizationId/settings/members/:userId/role"),
      memberRemove: post(
        "/app/:organizationId/settings/members/:userId/remove",
      ),
      invitationCancel: post(
        "/app/:organizationId/settings/members/invitations/:invitationId/cancel",
      ),
    },
    organizations: {
      index: get("/app/organizations"),
      newIndex: get("/app/organizations/new"),
      newAction: post("/app/organizations/new"),
      switch: post("/app/organizations/switch"),
    },
  },
  invitations: {
    show: get("/invitations/:token"),
    accept: post("/invitations/:token/accept"),
  },
});
