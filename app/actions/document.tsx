import type { Handle, RemixNode } from 'remix/component'
import { css } from 'remix/component'
import { ImportMap } from 'remix/component/server'

import { scriptEntry } from '../assets.ts'
import { tokenName } from '../ui/public/theme.ts'

export interface DocumentProps {
  children?: RemixNode
  head?: RemixNode
  title?: string
}

const DEFAULT_TITLE = 'Remix Playground'

const color = tokenName.color
const font = tokenName.font
const space = tokenName.spacing
const radius = tokenName.radius
const control = tokenName.control
const focusToken = tokenName.focus

// One light theme for now. Values are declared once under the names shared
// with theme.ts, so styles reference them through typed `theme.*` objects.
// Forced Colors Mode still gets system-color overrides for accessibility.
const rootStyle = css({
  [color.surface0]: '#dee2e6',
  [color.surface1]: '#f5f7fa',
  [color.surface2]: '#ffffff',
  [color.textPrimary]: '#20242a',
  [color.textMuted]: '#596069',
  [color.borderControl]: '#767676',
  [color.accent]: '#0b57d0',
  [color.accentText]: '#ffffff',
  [color.error]: '#b3261e',
  [color.focus]: `var(${color.accent})`,

  [font.family]: 'system-ui, -apple-system, "Segoe UI", sans-serif',
  [font.lineHeight]: '1.5',
  [font.size.xs]: '0.875rem',
  [font.size.sm]: '0.9375rem',
  [font.size.base]: '1rem',
  [font.size.lg]: '1.5rem',
  [font.size.xl]: '1.75rem',
  [font.size.xxl]: '2rem',
  [font.controlSize]: `max(var(${font.size.base}), 1em)`,

  [space.xs]: '2px',
  [space.sm]: '6px',
  [space.md]: '12px',
  [space.lg]: '20px',
  [space.xl]: '24px',
  [space.xxl]: '32px',
  [space.page]: '48px',

  [radius.sm]: '6px',
  [radius.md]: '8px',
  [radius.lg]: '16px',
  [control.minHeight]: '48px',
  [focusToken.width]: '3px',
  [focusToken.offset]: '2px',

  '@media (pointer: coarse)': { [control.minHeight]: '52px' },
  '@media (forced-colors: active)': {
    [color.surface0]: 'Canvas',
    [color.surface1]: 'Canvas',
    [color.surface2]: 'Canvas',
    [color.textPrimary]: 'CanvasText',
    [color.textMuted]: 'CanvasText',
    [color.borderControl]: 'ButtonBorder',
    [color.accent]: 'LinkText',
    [color.accentText]: 'Canvas',
    [color.error]: 'CanvasText',
    [color.focus]: 'Highlight',
  },
  colorScheme: 'light',
})

export function Document(handle: Handle<DocumentProps>) {
  return () => {
    let { children, head, title = DEFAULT_TITLE } = handle.props
    let { href, importMap, preloads } = scriptEntry

    return (
      <html lang="en" mix={rootStyle}>
        <head>
          <meta charSet="utf-8" />
          <meta name="viewport" content="width=device-width, initial-scale=1" />
          <meta name="color-scheme" content="light" />
          <meta name="text-scale" content="scale" />
          <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
          <title>{title}</title>
          {head}
          <ImportMap value={importMap} />
          {preloads.map((preloadHref) => (
            <link key={preloadHref} rel="modulepreload" href={preloadHref} />
          ))}
          <script type="module" src={href}></script>
        </head>
        <body mix={css({ margin: 0 })}>{children}</body>
      </html>
    )
  }
}
