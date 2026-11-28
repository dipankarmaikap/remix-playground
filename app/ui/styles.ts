import { css } from 'remix/component'

import { theme } from './public/theme.ts'

// Styles used by browser entries live under public/. Re-exported here so
// server-rendered pages can share them without importing a browser entry.
export {
  fieldStyle,
  focusRingStyle,
  inputStyle,
  labelStyle,
  textStyle,
} from './public/styles.ts'
export { theme } from './public/theme.ts'

export const formStyle = css({
  display: 'flex',
  flexDirection: 'column',
  gap: theme.spacing.lg,
})

export const buttonStyle = css({
  minHeight: theme.control.minHeight,
  paddingBlock: theme.spacing.md,
  paddingInline: theme.spacing.lg,
  font: 'inherit',
  fontWeight: 600,
  fontSize: theme.font.controlSize,
  color: theme.color.accentText,
  background: theme.color.accent,
  border: 0,
  borderRadius: theme.radius.md,
  cursor: 'pointer',
  '&:hover': { filter: 'brightness(1.08)' },
})

export const linkStyle = css({
  color: theme.color.accent,
  textUnderlineOffset: '3px',
})

// Form-level messages share one shape; `data-tone` selects the semantic color
// instead of maintaining two nearly identical generated rules. currentColor
// keeps the border in sync with the tone without a second declaration.
export const messageStyle = css({
  margin: 0,
  paddingBlock: theme.spacing.md,
  paddingInline: theme.spacing.md,
  borderRadius: theme.radius.md,
  border: '1px solid currentColor',
  background: theme.color.surface2,
  '&[data-tone="error"]': { color: theme.color.error },
  '&[data-tone="notice"]': { color: theme.color.accent },
})

export const fieldErrorStyle = css({
  margin: 0,
  color: theme.color.error,
  fontSize: theme.font.size.xs,
})
