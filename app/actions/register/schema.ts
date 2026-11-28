import * as s from 'remix/data-schema'
import * as f from 'remix/data-schema/form-data'

import { emailField } from '../email-schema.ts'

export const registerForm = f.object({
  name: f.field(
    s
      .string()
      .transform((value) => value.trim())
      .refine((value) => value.length > 0, 'Enter your name')
      .refine((value) => value.length <= 80, 'Keep your name under 80 characters'),
  ),
  email: emailField(),
  password: f.field(
    s
      .string()
      .refine((value) => value.length >= 8, 'Use a password with at least 8 characters')
      .refine((value) => value.length <= 1024, 'Keep your password under 1024 characters'),
  ),
})
