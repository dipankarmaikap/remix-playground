import * as s from 'remix/data-schema'
import * as checks from 'remix/data-schema/checks'
import * as f from 'remix/data-schema/form-data'

export const registerForm = f.object({
  name: f.field(
    s
      .string()
      .transform((value) => value.trim())
      .refine((value) => value.length > 0, 'Enter your name')
      .refine((value) => value.length <= 80, 'Keep your name under 80 characters'),
  ),
  email: f.field(
    s
      .string()
      .transform((value) => value.trim().toLowerCase())
      .pipe(checks.email()),
  ),
  password: f.field(
    s.string().refine((value) => value.length >= 8, 'Use a password with at least 8 characters'),
  ),
})
