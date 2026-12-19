import type { CSSProperties } from 'react'
import type { Theme } from './theme'

/** iOS 26 "Liquid Glass" surface for buttons and pills. */
export const glassStyle = (t: Theme): CSSProperties => ({
  background: t.glass,
  backdropFilter: t.wallpaper ? 'blur(12px) saturate(140%)' : 'blur(16px) saturate(180%)',
  WebkitBackdropFilter: t.wallpaper ? 'blur(12px) saturate(140%)' : 'blur(16px) saturate(180%)',
  border: `0.5px solid ${t.glassBorder}`,
  boxShadow: t.wallpaper
    ? 'inset 0 1px 0 rgb(255 255 255 / 0.25), inset 0 -1px 0 rgb(255 255 255 / 0.06), 0 4px 16px rgb(0 0 0 / 0.12)'
    : t.dark
    ? 'inset 0 1px 0 rgb(255 255 255 / 0.10), 0 6px 20px rgb(0 0 0 / 0.45)'
    : 'inset 0 1px 0 rgb(255 255 255 / 0.95), 0 6px 22px rgb(0 0 0 / 0.10)',
})

/** Use paint layers for the highlights so they survive the PNG export on WebKit. */
export function glassControl(t: Theme): CSSProperties {
  const base = glassStyle(t)
  if (!t.wallpaper) return base
  const shine = t.dark ? 0.32 : 0.72
  return {
    ...base,
    background: [
      `radial-gradient(ellipse 70% 50% at 28% 0%, rgb(255 255 255 / ${shine}), transparent 85%)`,
      'radial-gradient(ellipse 65% 42% at 76% 105%, rgb(255 255 255 / .42), transparent 85%)',
      'linear-gradient(180deg, rgb(255 255 255 / .12), transparent 32%, transparent 75%, rgb(12 25 50 / .14) 94%, rgb(255 255 255 / .32))',
      t.dark ? 'rgb(16 20 27 / .48)' : 'rgb(248 251 255 / .44)',
    ].join(', '),
    borderColor: t.dark ? 'rgb(255 255 255 / .55)' : 'rgb(255 255 255 / .9)',
  }
}
