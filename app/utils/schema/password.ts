import * as s from "remix/data-schema";
import * as f from "remix/data-schema/form-data";

export function passwordField({ minLength = 0 }: { minLength?: number } = {}) {
  return f.field(
    s
      .string()
      .refine(
        (value) =>
          minLength > 0 ? value.length >= minLength : value.length > 0,
        minLength > 0
          ? `Use a password with at least ${minLength} characters`
          : "Enter your password",
      )
      .refine(
        (value) => value.length <= 1024,
        "Keep your password under 1024 characters",
      ),
  );
}
