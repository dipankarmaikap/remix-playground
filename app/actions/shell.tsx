import type { Handle, RemixNode } from 'remix/component'
import { css } from 'remix/component'

import { theme } from '../ui/styles.ts'
import { Document } from './document.tsx'

export interface ShellProps {
  children?: RemixNode
  heading: string
  intro?: string
  title?: string
}

// Shell-only styles stay in the module that owns the markup; only styles used
// by more than one page live in app/ui/styles.ts.
const pageStyle = css({
  boxSizing: 'border-box',
  minHeight: '100vh',
  '@supports (min-height: 100dvh)': { minHeight: '100dvh' },
  margin: 0,
  paddingBlock: theme.spacing.page,
  paddingInline: theme.spacing.lg,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  background: theme.color.surface0,
  color: theme.color.textPrimary,
  fontFamily: theme.font.family,
  lineHeight: theme.font.lineHeight,
  WebkitFontSmoothing: 'antialiased',
  MozOsxFontSmoothing: 'grayscale',
  '& *, & *::before, & *::after': { boxSizing: 'border-box' },
})

const cardStyle = css({
  inlineSize: '100%',
  maxInlineSize: '440px',
  display: 'flex',
  flexDirection: 'column',
  gap: theme.spacing.xl,
  paddingBlock: theme.spacing.xxl,
  paddingInline: theme.spacing.xxl,
  borderRadius: theme.radius.lg,
  // The card boundary is perceivable, not purely decorative: use the same
  // 3:1 control token so the border stays clearly visible.
  border: `1px solid ${theme.color.borderControl}`,
  background: theme.color.surface1,
  '@media (max-width: 30em)': {
    paddingBlock: theme.spacing.xl,
    paddingInline: theme.spacing.lg,
  },
})

const headerStyle = css({
  display: 'flex',
  flexDirection: 'column',
  gap: theme.spacing.sm,
})

const headingStyle = css({
  margin: 0,
  fontSize: theme.font.size.xl,
  lineHeight: 1.2,
  letterSpacing: '-0.02em',
})

const introStyle = css({
  margin: 0,
  color: theme.color.textMuted,
})

export function Shell(handle: Handle<ShellProps>) {
  return () => {
    let { children, heading, intro, title } = handle.props

    return (
      <Document title={title}>
        <main mix={pageStyle}>
          <div mix={cardStyle}>
            <div mix={headerStyle}>
              <h1 mix={headingStyle}>
                {heading}
              </h1>
              {intro ? <p mix={introStyle}>{intro}</p> : null}
            </div>
            {children}
          </div>
        </main>
      </Document>
    )
  }
}
