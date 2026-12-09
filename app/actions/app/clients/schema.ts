import * as f from "remix/data-schema/form-data";

import { emailField } from "../../../utils/schema/email.ts";
import { nameField } from "../../../utils/schema/name.ts";

export const clientForm = f.object({
  name: nameField(),
  email: emailField(),
});
