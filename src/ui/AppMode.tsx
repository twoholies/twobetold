import { setAppMode, useMode } from '../lib/appearance'
import { NavButton } from './ios'

export const MoonIcon = (c = 'currentColor') => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill={c}><path d="M20.5 14.6A8.6 8.6 0 0 1 9.4 3.5a8.6 8.6 0 1 0 11.1 11.1z" /></svg>
)
export const SunIcon = (c = 'currentColor') => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="2.2" strokeLinecap="round">
    <circle cx="12" cy="12" r="4.2" fill={c} stroke="none" />
    <path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6" />
  </svg>
)

/** An app's own light / dark switch (its pages and all of its phone screens). */
export function AppModeButton({ app }: { app: string }) {
  const mode = useMode(app)
  const next = mode === 'dark' ? 'light' : 'dark'
  return (
    <NavButton onClick={() => setAppMode(app, next)} label={mode === 'dark' ? 'Light Mode' : 'Dark Mode'}>
      {mode === 'dark' ? SunIcon() : MoonIcon()}
    </NavButton>
  )
}
