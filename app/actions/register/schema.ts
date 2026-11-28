import * as s from "remix/data-schema";
import * as f from "remix/data-schema/form-data";

import { emailField } from "../../utils/schema/email.ts";
import { passwordField } from "../../utils/schema/password.ts";

export const registerForm = f.object({
  name: f.field(
    s
      .string()
      .transform((value) => value.trim())
      .refine((value) => value.length > 0, "Enter your name")
      .refine(
        (value) => value.length <= 80,
        "Keep your name under 80 characters",
      ),
  ),
  email: emailField(),
  password: passwordField({ minLength: 8 }),
});
