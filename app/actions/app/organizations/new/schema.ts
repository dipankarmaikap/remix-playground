import * as f from "remix/data-schema/form-data";

import { nameField } from "../../../../utils/schema/name.ts";

export const organizationForm = f.object({ name: nameField() });
