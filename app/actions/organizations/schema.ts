import * as s from "remix/data-schema";
import * as f from "remix/data-schema/form-data";

import { isInvitableRole, isRole } from "../../data/rbac.ts";
import { emailField } from "../../utils/schema/email.ts";

const nameField = f.field(
  s
    .string()
    .transform((value) => value.trim())
    .refine((value) => value.length > 0, "Enter a name")
    .refine((value) => value.length <= 80, "Keep the name under 80 characters"),
);

export const organizationForm = f.object({ name: nameField });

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
