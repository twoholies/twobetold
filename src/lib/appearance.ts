import { useSyncExternalStore } from 'react'
import { db } from '../db/schema'

/**
 * Light / dark mode. One global choice (Settings) plus an optional choice per app.
 * The editor pages follow it; the phone screens of that app are switched with it too,
 * and every screen keeps its own Dark Mode toggle afterwards.
 */
export type Mode = 'light' | 'dark'

const KEY = 'ui.theme'
const appKey = (app: string) => `${KEY}.${app}`
const listeners = new Set<() => void>()
let version = 0
const emit = () => { version++; listeners.forEach((l) => l()) }

export const THEMED_APPS = ['messages', 'instagram', 'tiktok', 'bereal', 'lockscreen', 'facetime', 'x', 'whatsapp', 'drafting'] as const

export const globalMode = (): Mode => (localStorage.getItem(KEY) === 'dark' ? 'dark' : 'light')
export const appOverride = (app: string): Mode | undefined => {
  const v = localStorage.getItem(appKey(app))
  return v === 'dark' || v === 'light' ? v : undefined
}
export const modeFor = (app?: string): Mode => (app && appOverride(app)) || globalMode()

export function useMode(app?: string): Mode {
  useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l) }, () => version)
  return modeFor(app)
}

/** Switch the phone screens of an app (or of every app) to dark or light. */
async function setScreens(app: string | null, dark: boolean) {
  const flip = <T extends { screen: { darkMode: boolean } }>(r: T) => { r.screen.darkMode = dark }
  const all = app === null
  await db.transaction('rw', [db.chats, db.igProfiles, db.igPosts, db.igStories, db.igLives, db.igScreens, db.ttProfiles, db.ttVideos, db.ttLives, db.ttInboxes, db.xScreens], async () => {
    if (all || app === 'messages') await db.chats.filter((c) => (c.app ?? 'imessage') === 'imessage').modify(flip)
    if (all || app === 'instagram') {
      await db.chats.filter((c) => c.app === 'instagram').modify(flip)
      await db.igProfiles.toCollection().modify(flip)
      await db.igPosts.toCollection().modify(flip)
      await db.igStories.toCollection().modify(flip)
      await db.igLives.toCollection().modify(flip)
      await db.igScreens.toCollection().modify(flip)
    }
    if (all || app === 'tiktok') {
      await db.chats.filter((c) => c.app === 'tiktok').modify(flip)
      await db.ttProfiles.toCollection().modify(flip)
      await db.ttVideos.toCollection().modify(flip)
      await db.ttLives.toCollection().modify(flip)
      await db.ttInboxes.toCollection().modify(flip)
    }
    if (all || app === 'x') await db.xScreens.toCollection().modify(flip)
    if (all || app === 'whatsapp') await db.chats.filter((c) => c.app === 'whatsapp').modify(flip)
  })
}

/** Settings: one mode for every app (clears the per-app choices). */
export async function setGlobalMode(m: Mode) {
  localStorage.setItem(KEY, m)
  for (const a of THEMED_APPS) localStorage.removeItem(appKey(a))
  emit()
  await setScreens(null, m === 'dark')
}

/** An app's own switch. */
export async function setAppMode(app: string, m: Mode) {
  localStorage.setItem(appKey(app), m)
  emit()
  await setScreens(app, m === 'dark')
}

/** The app a route belongs to: "/instagram/post/1" → "instagram". */
export const appOfPath = (path: string) => path.split('/')[1] || ''
