import { css } from 'remix/component'

import { theme } from './theme.ts'

// Imported by browser entries. Keep every local dependency of a browser module
// inside a public/ directory so the path itself declares that it is reachable.

// One rule for the shared focus indicator. It sets only `outline`, so it can
// sit alongside a control's own style in `mix` without competing with the
// control's other :focus-visible declarations.
export const focusRingStyle = css({
  '&:focus-visible': {
    outline: `${theme.focus.width} solid ${theme.color.focus}`,
    outlineOffset: theme.focus.offset,
  },
})

export const fieldStyle = css({
  display: 'flex',
  flexDirection: 'column',
  gap: theme.spacing.xs,
})

export const labelStyle = css({
  fontWeight: 600,
  fontSize: theme.font.size.sm,
})

export const inputStyle = css({
  inlineSize: '100%',
  minHeight: theme.control.minHeight,
  paddingBlock: theme.spacing.md,
  paddingInline: theme.spacing.md,
  font: 'inherit',
  fontSize: theme.font.controlSize,
  color: theme.color.textPrimary,
  background: theme.color.surface2,
  border: `1px solid ${theme.color.borderControl}`,
  borderRadius: theme.radius.md,
  '&:focus-visible': { borderColor: theme.color.accent },
  '&[aria-invalid="true"]': { borderColor: theme.color.error },
})

export const textStyle = css({
  margin: 0,
  color: theme.color.textMuted,
})
