import type { Handle } from 'remix/component'

import { routes } from '../routes.ts'
import { quietButtonStyle } from './styles.ts'

export interface SignOutFormProps {
  csrfToken: string
}

export function SignOutForm(handle: Handle<SignOutFormProps>) {
  return () => (
    <form method="post" action={routes.logout.href()}>
      <input type="hidden" name="_csrf" value={handle.props.csrfToken} autoComplete="off" />
      <button type="submit" mix={quietButtonStyle}>
        Sign out
      </button>
    </form>
  )
}
