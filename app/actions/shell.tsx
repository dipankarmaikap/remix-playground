import type { Handle, RemixNode } from 'remix/component'

import { cardStyle, headerStyle, headingStyle, introStyle, pageStyle } from '../ui/styles.ts'
import { Document } from './document.tsx'

export interface ShellProps {
  children?: RemixNode
  heading: string
  intro?: string
  title?: string
}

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
