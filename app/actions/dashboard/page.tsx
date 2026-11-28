import type { Handle } from 'remix/component'
import { css } from 'remix/component'

import type { User } from '../../data/tables.ts'
import { routes } from '../../routes.ts'
import { focusRingStyle, linkStyle, theme } from '../../ui/styles.ts'
import { SignOutForm } from '../../ui/sign-out-form.tsx'
import { Shell } from '../shell.tsx'

export interface DashboardPageProps {
  csrfToken: string
  user: User
}

export function DashboardPage(handle: Handle<DashboardPageProps>) {
  return () => {
    let { csrfToken, user } = handle.props

    return (
      <Shell
        title="Dashboard — Remix Playground"
        heading="Dashboard"
        intro={`Hello, ${user.name}. This page is only visible when you're signed in.`}
      >
        <dl mix={detailsStyle}>
          <div mix={rowStyle}>
            <dt mix={termStyle}>Email</dt>
            <dd mix={valueStyle}>{user.email}</dd>
          </div>
          <div mix={rowStyle}>
            <dt mix={termStyle}>Member since</dt>
            <dd mix={valueStyle}>{new Date(user.created_at).toLocaleDateString()}</dd>
          </div>
        </dl>

        <SignOutForm csrfToken={csrfToken} />

        <p mix={css({ margin: 0 })}>
          <a href={routes.home.href()} mix={[linkStyle, focusRingStyle]}>
            Back home
          </a>
        </p>
      </Shell>
    )
  }
}

const detailsStyle = css({
  margin: 0,
  display: 'flex',
  flexDirection: 'column',
  gap: theme.spacing.md,
})

const rowStyle = css({
  display: 'flex',
  flexDirection: 'column',
  gap: theme.spacing.xs,
  padding: theme.spacing.md,
  borderRadius: theme.radius.md,
  background: theme.color.surface2,
  border: `1px solid ${theme.color.borderControl}`,
})

const termStyle = css({
  margin: 0,
  fontSize: theme.font.size.xs,
  color: theme.color.textMuted,
})

const valueStyle = css({
  margin: 0,
  overflowWrap: 'anywhere',
})
