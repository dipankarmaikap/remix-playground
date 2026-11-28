import * as s from 'remix/data-schema'
import * as f from 'remix/data-schema/form-data'

import { emailField } from '../email-schema.ts'

export const loginForm = f.object({
  email: emailField(),
  password: f.field(
    s
      .string()
      .refine((value) => value.length > 0, 'Enter your password')
      .refine((value) => value.length <= 1024, 'Keep your password under 1024 characters'),
  ),
})
