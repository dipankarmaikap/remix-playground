import * as s from 'remix/data-schema'
import * as checks from 'remix/data-schema/checks'
import * as f from 'remix/data-schema/form-data'

/** Shared email field schema: normalize, cap input size, then validate. */
export function emailField() {
  return f.field(
    s
      .string()
      .transform((value) => value.trim().toLowerCase())
      .refine((value) => value.length <= 254, 'Keep your email under 254 characters')
      .pipe(checks.email()),
  )
}
