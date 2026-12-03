import * as s from "remix/data-schema";
import * as f from "remix/data-schema/form-data";

export function nameField() {
  return f.field(
    s
      .string()
      .transform((value) => value.trim())
      .refine((value) => value.length > 0, "Enter a name")
      .refine(
        (value) => value.length <= 80,
        "Keep the name under 80 characters",
      ),
  );
}
