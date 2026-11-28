import type { Handle } from 'remix/component'
import { css } from 'remix/component'

import type { User } from '../data/users.ts'
import { routes } from '../routes.ts'
import { linkStyle, quietButtonStyle } from '../ui/styles.ts'
import { Shell } from '../ui/shell.tsx'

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
            <dd mix={valueStyle}>{new Date(user.createdAt).toLocaleDateString()}</dd>
          </div>
        </dl>

        <form method="post" action={routes.logout.href()}>
          <input type="hidden" name="_csrf" value={csrfToken} />
          <button type="submit" mix={quietButtonStyle}>
            Sign out
          </button>
        </form>

        <p mix={css({ margin: 0 })}>
          <a href={routes.home.href()} mix={linkStyle}>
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
  gap: '12px',
})

const rowStyle = css({
  display: 'flex',
  flexDirection: 'column',
  gap: '2px',
  padding: '12px',
  borderRadius: '8px',
  background: 'var(--surface-2)',
  border: '1px solid var(--border)',
})

const termStyle = css({
  margin: 0,
  fontSize: '0.85rem',
  color: 'var(--text-muted)',
})

const valueStyle = css({
  margin: 0,
  overflowWrap: 'anywhere',
})
