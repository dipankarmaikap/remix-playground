// Token names are the single source of truth. document.tsx declares values
// under these names, and `theme.*` holds typed var() references for styles, so
// a typo or rename fails typechecking instead of silently emitting an
// undefined custom property.
export const tokenName = {
  color: {
    surface0: '--surface-0',
    surface1: '--surface-1',
    surface2: '--surface-2',
    textPrimary: '--text-primary',
    textMuted: '--text-muted',
    borderControl: '--border-control',
    accent: '--accent',
    accentText: '--accent-text',
    error: '--error',
    focus: '--focus',
  },
  font: {
    family: '--font-family-ui',
    lineHeight: '--line-height-body',
    controlSize: '--control-font-size',
    size: {
      xs: '--font-size-14',
      sm: '--font-size-15',
      base: '--font-size-16',
      lg: '--font-size-24',
      xl: '--font-size-28',
      xxl: '--font-size-32',
    },
  },
  spacing: {
    xs: '--space-2',
    sm: '--space-6',
    md: '--space-12',
    lg: '--space-20',
    xl: '--space-24',
    xxl: '--space-32',
    page: '--space-48',
  },
  radius: {
    sm: '--radius-sm',
    md: '--radius-control',
    lg: '--radius-card',
  },
  control: {
    minHeight: '--control-min-height',
  },
  focus: {
    width: '--focus-ring-width',
    offset: '--focus-ring-offset',
  },
} as const

type TokenRefs<T> = {
  [K in keyof T]: T[K] extends string ? `var(${T[K]})` : TokenRefs<T[K]>
}

function toRefs(names: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(names).map(([key, value]) => [
      key,
      typeof value === 'string' ? `var(${value})` : toRefs(value as Record<string, unknown>),
    ]),
  )
}

export const theme = toRefs(tokenName) as TokenRefs<typeof tokenName>
