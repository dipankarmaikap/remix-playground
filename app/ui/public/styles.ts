import { css } from 'remix/component'

// Imported by browser entries. Keep every local dependency of a browser module
// inside a public/ directory so the path itself declares that it is reachable.

export const fieldStyle = css({
  display: 'flex',
  flexDirection: 'column',
  gap: '6px',
})

export const labelRowStyle = css({
  display: 'flex',
  alignItems: 'baseline',
  justifyContent: 'space-between',
  gap: '12px',
})

export const labelStyle = css({
  fontWeight: 600,
  fontSize: '0.95rem',
})

export const inputStyle = css({
  inlineSize: '100%',
  minHeight: '48px',
  paddingBlock: '10px',
  paddingInline: '12px',
  font: 'inherit',
  fontSize: 'max(1rem, 1em)',
  color: 'var(--text-primary)',
  background: 'var(--surface-2)',
  border: '1px solid var(--border-control)',
  borderRadius: '8px',
  '&:focus-visible': {
    outline: '3px solid var(--focus)',
    outlineOffset: '2px',
    borderColor: 'var(--accent)',
  },
  '&[aria-invalid="true"]': { borderColor: 'var(--error)' },
  '@media (pointer: coarse)': { minHeight: '52px' },
})

export const toggleStyle = css({
  appearance: 'none',
  border: 0,
  paddingBlock: '10px',
  paddingInline: '12px',
  minHeight: '48px',
  font: 'inherit',
  fontSize: '0.85rem',
  color: 'var(--accent)',
  background: 'transparent',
  cursor: 'pointer',
  '&:focus-visible': { outline: '3px solid var(--focus)', outlineOffset: '2px' },
  '&[aria-pressed="true"]': {
    background: 'color-mix(in oklab, var(--accent) 14%, var(--surface-2))',
    borderRadius: '6px',
    textDecoration: 'underline',
  },
})

export const textStyle = css({
  margin: 0,
  color: 'var(--text-muted)',
})
