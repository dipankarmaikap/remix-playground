import type { Handle, RemixNode } from 'remix/component'
import { css } from 'remix/component'

import { Document } from '../actions/document.tsx'
import { cardStyle, headerStyle, headingStyle, introStyle, pageStyle } from './styles.ts'

export interface ShellProps {
  title?: string
  heading: string
  intro?: string
  children?: RemixNode
}

export function Shell(handle: Handle<ShellProps>) {
  return () => {
    let { title, heading, intro, children } = handle.props

    return (
      <Document title={title}>
        <main mix={pageStyle}>
          <section aria-labelledby="page-heading" mix={cardStyle}>
            <div mix={headerStyle}>
              <h1 id="page-heading" mix={headingStyle}>
                {heading}
              </h1>
              {intro ? <p mix={introStyle}>{intro}</p> : null}
            </div>
            {children}
          </section>
        </main>
      </Document>
    )
  }
}

export const dividerStyle = css({
  height: '1px',
  background: 'var(--border)',
  marginBlock: '4px',
})
