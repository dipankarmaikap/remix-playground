import { css } from 'remix/component'

export const pageStyle = css({
  '--surface-0': '#dee2e6',
  '--surface-1': '#f5f7fa',
  '--surface-2': '#ffffff',
  '--text-primary': '#20242a',
  '--text-muted': '#596069',
  '--border': '#c3cad2',
  '--accent': '#0b57d0',
  '--accent-text': '#ffffff',
  '--error': '#b3261e',
  '@media (prefers-color-scheme: dark)': {
    '--surface-0': '#1b1f23',
    '--surface-1': '#282d33',
    '--surface-2': '#31373e',
    '--text-primary': '#e9edf1',
    '--text-muted': '#a8b0b9',
    '--border': '#4b535c',
    '--accent': '#8ab4f8',
    '--accent-text': '#0d1216',
    '--error': '#ffb4ab',
  },
  minHeight: '100vh',
  margin: 0,
  padding: '48px 20px',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  background: 'var(--surface-0)',
  color: 'var(--text-primary)',
  fontFamily: 'system-ui, -apple-system, "Segoe UI", sans-serif',
  fontSize: '16px',
  lineHeight: 1.5,
  WebkitFontSmoothing: 'antialiased',
  MozOsxFontSmoothing: 'grayscale',
  '& *, & *::before, & *::after': { boxSizing: 'border-box' },
})

export const cardStyle = css({
  width: '100%',
  maxWidth: '440px',
  padding: '32px',
  display: 'flex',
  flexDirection: 'column',
  gap: '24px',
  borderRadius: '16px',
  border: '1px solid var(--border)',
  background: 'var(--surface-1)',
  '@media (max-width: 480px)': { padding: '24px 20px' },
})

export const headerStyle = css({
  display: 'flex',
  flexDirection: 'column',
  gap: '8px',
})

export const headingStyle = css({
  margin: 0,
  fontSize: '1.75rem',
  lineHeight: 1.2,
  letterSpacing: '-0.02em',
})

export const introStyle = css({
  margin: 0,
  color: 'var(--text-muted)',
})

export const formStyle = css({
  display: 'flex',
  flexDirection: 'column',
  gap: '20px',
})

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
  width: '100%',
  minHeight: '48px',
  padding: '10px 12px',
  font: 'inherit',
  fontSize: 'max(1rem, 1em)',
  color: 'var(--text-primary)',
  background: 'var(--surface-2)',
  border: '1px solid var(--border)',
  borderRadius: '8px',
  '&:focus-visible': {
    outline: '3px solid var(--accent)',
    outlineOffset: '2px',
    borderColor: 'var(--accent)',
  },
  '&[aria-invalid="true"]': { borderColor: 'var(--error)' },
  '@media (pointer: coarse)': { minHeight: '52px' },
})

export const toggleStyle = css({
  appearance: 'none',
  border: 0,
  padding: '6px 2px',
  minHeight: '32px',
  font: 'inherit',
  fontSize: '0.85rem',
  color: 'var(--accent)',
  background: 'transparent',
  cursor: 'pointer',
  '&:focus-visible': { outline: '2px solid var(--accent)', outlineOffset: '2px' },
})

export const buttonStyle = css({
  minHeight: '48px',
  padding: '12px 20px',
  font: 'inherit',
  fontWeight: 600,
  fontSize: 'max(1rem, 1em)',
  color: 'var(--accent-text)',
  background: 'var(--accent)',
  border: 0,
  borderRadius: '8px',
  cursor: 'pointer',
  '&:hover': { filter: 'brightness(1.08)' },
  '&:focus-visible': { outline: '3px solid var(--accent)', outlineOffset: '3px' },
  '@media (pointer: coarse)': { minHeight: '52px' },
})

export const quietButtonStyle = css({
  minHeight: '44px',
  padding: '8px 16px',
  font: 'inherit',
  color: 'var(--text-primary)',
  background: 'var(--surface-2)',
  border: '1px solid var(--border)',
  borderRadius: '8px',
  cursor: 'pointer',
  '&:focus-visible': { outline: '3px solid var(--accent)', outlineOffset: '2px' },
})

export const linkStyle = css({
  color: 'var(--accent)',
  textUnderlineOffset: '3px',
  '&:focus-visible': { outline: '3px solid var(--accent)', outlineOffset: '2px' },
})

export const textStyle = css({
  margin: 0,
  color: 'var(--text-muted)',
})

export const errorStyle = css({
  margin: 0,
  padding: '10px 12px',
  borderRadius: '8px',
  border: '1px solid var(--error)',
  color: 'var(--error)',
  background: 'var(--surface-2)',
})

export const fieldErrorStyle = css({
  margin: 0,
  color: 'var(--error)',
  fontSize: '0.9rem',
})

export const noticeStyle = css({
  margin: 0,
  padding: '10px 12px',
  borderRadius: '8px',
  border: '1px solid var(--accent)',
  color: 'var(--accent)',
  background: 'var(--surface-2)',
})

export const navStyle = css({
  display: 'flex',
  flexWrap: 'wrap',
  gap: '12px 20px',
  alignItems: 'center',
})
