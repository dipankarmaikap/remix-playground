import * as f from "remix/data-schema/form-data";

import { nameField } from "../../../utils/schema/name.ts";

export const nameForm = f.object({ name: nameField() });
