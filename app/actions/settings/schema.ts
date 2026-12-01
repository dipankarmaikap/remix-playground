import * as s from "remix/data-schema";
import * as f from "remix/data-schema/form-data";

import { isInvitableRole, isRole } from "../../data/rbac.ts";
import { emailField } from "../../utils/schema/email.ts";
import { nameField } from "../../utils/schema/name.ts";

export const profileForm = f.object({ name: nameField() });

export const organizationForm = f.object({ name: nameField() });

export const invitationForm = f.object({
  email: emailField(),
  role: f.field(
    s
      .string()
      .refine((value) => isInvitableRole(value), "Choose Admin or Member"),
  ),
});

export const memberRoleForm = f.object({
  role: f.field(
    s.string().refine((value) => isRole(value), "Choose a valid role"),
  ),
});
