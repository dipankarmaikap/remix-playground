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
});
