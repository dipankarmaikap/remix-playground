import { form, get, post, route } from "remix/routes";

export const routes = route({
  assets: get("/assets/*path"),
  home: "/",
  login: form("/login"),
  register: form("/register"),
  dashboard: get("/dashboard"),
  settings: get("/settings"),
  logout: post("/logout"),
  health: get("/health"),
  organizations: {
    index: get("/organizations"),
    newIndex: get("/organizations/new"),
    newAction: post("/organizations/new"),
    switch: post("/organizations/:organizationId/switch"),
    members: get("/organizations/:organizationId/members"),
    invite: post("/organizations/:organizationId/members/invite"),
    memberRole: post("/organizations/:organizationId/members/:userId/role"),
    memberRemove: post("/organizations/:organizationId/members/:userId/remove"),
    settingsIndex: get("/organizations/:organizationId/settings"),
    settingsAction: post("/organizations/:organizationId/settings"),
    delete: post("/organizations/:organizationId/settings/delete"),
    invitationCancel: post(
      "/organizations/:organizationId/invitations/:invitationId/cancel",
    ),
  },
  invitations: {
    show: get("/invitations/:token"),
    accept: post("/invitations/:token/accept"),
  },
});
