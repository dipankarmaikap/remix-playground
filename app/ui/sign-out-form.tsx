import type { Handle } from 'remix/component'
import { css } from 'remix/component'

import { routes } from '../routes.ts'
import { focusRingStyle, theme } from './styles.ts'

export interface SignOutFormProps {
  csrfToken: string
}

const quietButtonStyle = css({
  minHeight: theme.control.minHeight,
  paddingBlock: theme.spacing.sm,
  paddingInline: theme.spacing.lg,
  font: 'inherit',
  color: theme.color.textPrimary,
  background: theme.color.surface2,
  border: `1px solid ${theme.color.borderControl}`,
  borderRadius: theme.radius.md,
  cursor: 'pointer',
  '&:hover': {
    background: `color-mix(in oklab, ${theme.color.textPrimary} 6%, ${theme.color.surface2})`,
    borderColor: theme.color.textMuted,
  },
  '&:active': {
    background: `color-mix(in oklab, ${theme.color.textPrimary} 12%, ${theme.color.surface2})`,
    borderColor: theme.color.textMuted,
  },
})

export function SignOutForm(handle: Handle<SignOutFormProps>) {
  return () => (
    <form method="post" action={routes.logout.href()}>
      <input type="hidden" name="_csrf" value={handle.props.csrfToken} autoComplete="off" />
      <button type="submit" mix={[quietButtonStyle, focusRingStyle]}>
        Sign out
      </button>
    </form>
  )
}
