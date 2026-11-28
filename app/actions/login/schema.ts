import * as f from "remix/data-schema/form-data";

import { emailField } from "../../utils/schema/email.ts";
import { passwordField } from "../../utils/schema/password.ts";

export const loginForm = f.object({
  email: emailField(),
  password: passwordField(),
});
