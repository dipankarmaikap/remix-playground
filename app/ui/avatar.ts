// Browser entries import ./public/avatar.ts directly. Server-rendered pages
// come through here, mirroring the ui/button.ts re-export.
export { avatar, initials, type AvatarOptions } from "./public/avatar.ts";
