import { createContext, useContext } from 'react'
import type { XLivePost } from '../../../db/schema'
import type { SheetAction } from '../../../ui/sheets'
import type { XPeople } from '../common'
import type { XTheme } from '../theme'

export type Route =
  | { k: 'post'; id: string }
  | { k: 'profile'; id: string }
  | { k: 'edit'; characterId?: string }
  | { k: 'compose'; replyTo?: string; quote?: string; edit?: string }
  | { k: 'bookmarks' }
  | { k: 'lists' }
  | { k: 'dm'; id: string }

export type Tab = 'home' | 'search' | 'spark' | 'bell' | 'chat'

export type Live = {
  projectId: string
  me: string // the active X account ID
  people: XPeople
  t: XTheme
  posts: XLivePost[]
  byId: Map<string, XLivePost>
  push: (r: Route) => void
  pop: () => void
  setTab: (t: Tab) => void
  openDrawer: () => void
  shot: (postId: string) => void // Save image: a phone screenshot of the post
  sheet: (title: string | undefined, actions: SheetAction[]) => void
}

export const LiveCtx = createContext<Live | null>(null)
export const useLive = () => useContext(LiveCtx)!

/** Space under the iPhone status bar / above the home indicator. */
export const SAFE_TOP = 'max(env(safe-area-inset-top), 12px)'
export const SAFE_BOTTOM = 'env(safe-area-inset-bottom)'
