import type { CSSProperties } from 'react'
import type { Theme } from './theme'

/** iOS 26 "Liquid Glass" surface for buttons and pills. */
export const glassStyle = (t: Theme): CSSProperties => ({
  background: t.glass,
  backdropFilter: 'blur(16px) saturate(180%)',
  WebkitBackdropFilter: 'blur(16px) saturate(180%)',
  border: `0.5px solid ${t.glassBorder}`,
  boxShadow: t.dark
    ? 'inset 0 1px 0 rgb(255 255 255 / 0.10), 0 6px 20px rgb(0 0 0 / 0.45)'
    : 'inset 0 1px 0 rgb(255 255 255 / 0.95), 0 6px 22px rgb(0 0 0 / 0.10)',
})
