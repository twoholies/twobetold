import { useEffect, useSyncExternalStore } from 'react'

/**
 * Date & Time (Settings). "Automatic" shows the device's current time and date on
 * every phone screen (status bar, lock screen clock and date); "Manual" uses the
 * time typed on each screen.
 */
export type TimeMode = 'auto' | 'manual'

const KEY = 'ui.datetime'
const KEY24 = 'ui.time24'
const listeners = new Set<() => void>()
let version = 0
const emit = () => { version++; listeners.forEach((l) => l()) }
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l) } }

export const timeMode = (): TimeMode => (localStorage.getItem(KEY) === 'auto' ? 'auto' : 'manual')
export const is24h = () => localStorage.getItem(KEY24) === '1'
export function setTimeMode(m: TimeMode) { localStorage.setItem(KEY, m); emit() }
export function set24h(v: boolean) { localStorage.setItem(KEY24, v ? '1' : '0'); emit() }

/** Clock text as iOS draws it: "9:41" or, with 24-hour time, "21:41". */
export function clockText(d = new Date(), h24 = is24h()) {
  const m = String(d.getMinutes()).padStart(2, '0')
  const h = d.getHours()
  return h24 ? `${String(h).padStart(2, '0')}:${m}` : `${h % 12 || 12}:${m}`
}
/** Lock screen date: "Tue Dec 15". */
export const dateText = (d = new Date()) =>
  d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }).replace(',', '')

/** The status bar time to show for a screen whose manual time is `manual`. */
export const shownTime = (manual: string) => (timeMode() === 'auto' ? clockText() : manual)

/** Re-renders when the setting changes and, in Automatic mode, every minute. */
export function useDateTime() {
  useSyncExternalStore(subscribe, () => version)
  const auto = timeMode() === 'auto'
  useEffect(() => {
    if (!auto) return
    let t: number
    const tick = () => { emit(); t = window.setTimeout(tick, 60_000 - (Date.now() % 60_000) + 50) }
    t = window.setTimeout(tick, 60_000 - (Date.now() % 60_000) + 50)
    return () => clearTimeout(t)
  }, [auto])
  return {
    auto,
    h24: is24h(),
    time: (manual: string) => (auto ? clockText() : manual),
    date: (manual: string) => (auto ? dateText() : manual),
  }
}
